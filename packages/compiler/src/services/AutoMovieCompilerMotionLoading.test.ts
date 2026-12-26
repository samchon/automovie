import type { IAutoMovieStagingCompilation } from "@automovie/interface";
import { AutoMovieKinematicsMotionChecking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieCompiler, AutoMovieCompilerMotionLoading, AutoMovieCompilerMotionStoring } from "../index";
import { writeStored } from "../internal/motion-archive/writeStored";
import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { createCutCordCompilation } from "../internal/test/createCutCordCompilation";
import { createReportedCompilation } from "../internal/test/createReportedCompilation";
import { sealStored } from "../internal/test/sealStored";
import { slidingUntil } from "../internal/test/slidingUntil";

describe("Loading a motion", (): void => {
  const store = (compilation: IAutoMovieStagingCompilation = SLIDING_COMPILATION): Uint8Array => {
    const bytes = AutoMovieCompilerMotionStoring.store({ compilation, identity: "one" });
    assert.ok(bytes.success);
    return bytes.value;
  };
  const load = (bytes: Uint8Array): IAutoMovieStagingCompilation => {
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes, identity: "one" });
    assert.ok(loaded.success);
    return loaded.value;
  };
  const refuse = (bytes: Uint8Array, identity: string = "one") => {
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes, identity });
    assert.ok(!loaded.success);
    assert.equal(loaded.value, null);
    return loaded.errors;
  };
  /** Bytes with one bit turned. */
  const damage = (bytes: Uint8Array, place: number, bit: number = 1): Uint8Array => {
    const damaged: Uint8Array = bytes.slice();
    damaged[place] = damaged[place]! ^ bit;
    return damaged;
  };

  test("what is read equals what was stored", (): void => {
    assert.deepEqual(load(store()), SLIDING_COMPILATION);
  });

  describe("report archive grammar", (): void => {
    const requested: IAutoMovieStagingCompilation["report"] = {
      ...SLIDING_COMPILATION.report,
      asked: ["near", "corrections", "comfort"],
      corrections: [],
      comfort: [],
    };

    test("distinguishes unrequested sections from requested empty lists", (): void => {
      for (const report of [SLIDING_COMPILATION.report, requested]) {
        const bytes: Uint8Array = store({ ...SLIDING_COMPILATION, report });
        const loaded: IAutoMovieStagingCompilation = load(bytes);
        assert.deepEqual(loaded.report, report);
        assert.deepEqual(store(loaded), bytes);
      }
    });

    for (const fields of [["asked"], ["corrections"], ["comfort"], ["asked", "corrections", "comfort"]] as const)
      test(`locates invalid ${fields.join(" and ")} entries in an intact archive`, (): void => {
        const report = { ...requested };
        for (const field of fields)
          Object.assign(report, { [field]: field === "asked" ? ["unknown", "corrections", "comfort"] : [null] });

        // Exercise the reader even when the public writer rejects this report.
        const written = writeStored({ compilation: { ...SLIDING_COMPILATION, report }, identity: "one" });
        assert.ok(written.success);
        const errors = refuse(written.value);
        assert.deepEqual(errors.map((error) => error.segments), fields.map((field) => ["report", field, 0]));
        for (const [index, error] of errors.entries()) {
          assert.equal(error.domain, "compiler");
          assert.equal(error.producer, "AutoMovieCompilerMotionLoading.load");
          assert.equal(error.severity, "error");
          assert.equal(error.kind, "damaged");
          assert.ok(AutoMovieCompiler.describe(error).includes(`$.report.${fields[index]}[0]`));
        }
      });
  });

  describe("populated report archive", (): void => {
    test("reads the compiled corrections and comfort without changing the bytes", (): void => {
      const compilation: IAutoMovieStagingCompilation = createReportedCompilation();
      const bytes: Uint8Array = store(compilation);
      const result: IAutoMovieStagingCompilation = load(bytes);
      assert.deepEqual(result, compilation);
      assert.deepEqual(store(result), bytes);
    });

    test("identifies both a damaged opponent and the coordinate in a second comfort row", (): void => {
      const { motion, report } = createReportedCompilation();
      const correction = report.corrections![0]!;
      const comfort = report.comfort![0]!;
      const malformed = {
        ...report,
        corrections: [{ ...correction, for: [{ type: "statement", statement: null }] }],
        comfort: [comfort, { ...comfort, played: { ...comfort.played, coordinate: null } }],
      };
      const written = writeStored({
        compilation: { motion, report: malformed as unknown as IAutoMovieStagingCompilation["report"] },
        identity: "one",
      });
      assert.ok(written.success);
      assert.deepEqual(refuse(written.value).map(({ kind, segments }) => [kind, ...segments]), [
        ["damaged", "report", "corrections", 0, "for", 0, "statement"],
        ["damaged", "report", "comfort", 1, "played", "coordinate"],
      ]);
    });
  });

  test("a motion without length is read like any other", (): void => {
    assert.deepEqual(load(store(slidingUntil(0))), slidingUntil(0));
  });

  test("a cord that is cut and a way that repeats are read like any other", (): void => {
    assert.deepEqual(load(store(createCutCordCompilation())), createCutCordCompilation());
    // The whole cord has the points 0 to 2.
    const compilation: IAutoMovieStagingCompilation = createCutCordCompilation(3);
    const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity: "one" });
    assert.ok(!stored.success);
    assert.deepEqual(stored.errors.map(({ kind, segments }) => [kind, ...segments]), [["damaged", "bodies", 0, "loose", 1, "from", "points", 9]]);
  });

  test("a damage, a cut and another program each have their own reason", (): void => {
    assert.equal(refuse(damage(store(), store().length >> 1))[0]!.kind, "damaged");
    assert.equal(refuse(store().slice(0, -4))[0]!.kind, "damaged");
    assert.equal(refuse(store(), "two")[0]!.kind, "unsupported");
  });

  test("one turned bit in any byte is refused, and the part that it hits is named", (): void => {
    const bytes: Uint8Array = store();
    for (let i: number = 0; i < bytes.length; ++i) {
      const { kind, segments } = refuse(damage(bytes, i, 1 << i % 8))[0]!;
      assert.deepEqual([kind, ...segments], i < 8 ? ["unsupported", "bytes", 0] : i < 144 ? ["damaged", "bytes", 112] : ["damaged", "bytes", 144]);
    }
  });

  test("every beginning and one byte more are refused with the number of bytes", (): void => {
    const bytes: Uint8Array = store();
    for (let length: number = 0; length < bytes.length; ++length) {
      const finding = refuse(bytes.slice(0, length))[0]!;
      assert.equal(finding.kind, "damaged");
      assert.equal(finding.value, length);
      assert.ok(finding.reason.includes(` ${(length < 144 ? 144 : bytes.length) - length} bytes `));
    }
    const longer: Uint8Array = new Uint8Array(bytes.length + 1);
    longer.set(bytes);
    assert.deepEqual(refuse(longer)[0]!.segments, ["bytes", 72]);
  });

  test("another form is told from a damage", (): void => {
    const finding = refuse(sealStored(damage(store(), 8)))[0]!;
    assert.deepEqual([finding.kind, ...finding.segments], ["unsupported", "bytes", 8]);
  });

  test("the bytes may lie in a larger buffer and be used again afterwards", (): void => {
    const bytes: Uint8Array = store();
    const larger: Uint8Array = new Uint8Array(bytes.length + 20);
    larger.set(bytes, 13);
    const loaded: IAutoMovieStagingCompilation = load(larger.subarray(13, 13 + bytes.length));
    larger.fill(255);
    assert.deepEqual(loaded, SLIDING_COMPILATION);
  });

  test("a changed payload with a right digest ends in a value that is stored again or in the damage", (): void => {
    const bytes: Uint8Array = store();
    const ends = { value: 0, damage: 0 };
    let state: number = 1;
    const draw = (count: number): number => {
      // A linear congruence with an odd addend and a factor of 1 modulo 4 visits all 2^32 states.
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor((state / 0x100000000) * count);
    };
    for (let i: number = 0; i < 2000; ++i) {
      const changed: Uint8Array = bytes.slice();
      for (let j: number = draw(4); j >= 0; --j) changed[144 + draw(bytes.length - 144)] = draw(256);
      const loaded = AutoMovieCompilerMotionLoading.load({ bytes: sealStored(changed), identity: "one" });
      if (loaded.success) {
        // What passes the check is a whole compilation: it can be stored, and comes back as the same bytes.
        const again: Uint8Array = store(loaded.value);
        assert.deepEqual(store(load(again)), again, `change ${i}`);
        ++ends.value;
      } else {
        assert.equal(loaded.value, null);
        assert.ok(loaded.errors.length > 0);
        assert.ok(loaded.errors.every(({ kind }) => kind === "damaged"), `change ${i}: ${JSON.stringify(loaded.errors)}`);
        ++ends.damage;
      }
    }
    // Neither end stands alone for the other.
    assert.ok(ends.value > 0 && ends.damage > 0, JSON.stringify(ends));
  });

  test("lists that each claim all bytes that are left take no memory for it", (): void => {
    // 200 lists in one another at the front of 64 kB. The rest is no value.
    const bytes: Uint8Array = new Uint8Array(144 + 65536).fill(255);
    bytes.set(store().subarray(0, 144));
    const view: DataView = new DataView(bytes.buffer);
    for (let i: number = 0; i < 200; ++i) {
      const at: number = 144 + 9 * i;
      bytes[at] = 7;
      view.setFloat64(at + 1, bytes.length - at - 9, true);
    }
    const sealed: Uint8Array = sealStored(bytes);
    const before: number = process.memoryUsage().heapUsed;
    assert.equal(refuse(sealed)[0]!.kind, "damaged");
    // The claims add up to 13 million members, which would be 103 MB.
    assert.ok(process.memoryUsage().heapUsed - before < 10e6);
  });

  test("numbers that point nowhere and halves of two motions are refused as the check says", (): void => {
    const { motion, report } = SLIDING_COMPILATION;
    const broken: IAutoMovieStagingCompilation["motion"] = {
      ...motion, bodies: motion.bodies.map((body) => ({ ...body, coordinates: Int32Array.of(99) })),
    };
    const checked = AutoMovieKinematicsMotionChecking.check({ motion: broken });
    assert.ok(!checked.success);
    // It writes without a check, so it stands for a program with a fault.
    const write = (compilation: IAutoMovieStagingCompilation): Uint8Array => {
      const written = writeStored({ compilation, identity: "one" });
      assert.ok(written.success);
      return written.value;
    };
    assert.deepEqual(refuse(write({ motion: broken, report })), checked.errors);
    const errors = refuse(write({ motion, report: { ...report, motion: "another", staging: "walk" } }));
    assert.deepEqual(errors.map((error) => [error.kind, ...error.segments]), [["damaged", "report", "motion"], ["damaged", "report", "staging"]]);
  });

  test("deterministically refuses malformed rows with named paths, wrong header lengths, and report identity mismatches (Item 17)", (): void => {
    const { motion, report } = SLIDING_COMPILATION;
    const writeUnchecked = (compilation: IAutoMovieStagingCompilation): Uint8Array => {
      const written = writeStored({ compilation, identity: "one" });
      assert.ok(written.success);
      return written.value;
    };

    // Deterministic malformed rows with exact named paths.
    const badPlacement = {
      ...motion,
      bodies: motion.bodies.map((body) => ({
        ...body,
        placements: body.placements.map((p) => ({ ...p, place: 77 })),
      })),
    };
    const badPlacementErrors = refuse(writeUnchecked({ motion: badPlacement, report }));
    assert.deepEqual(
      badPlacementErrors.map((e) => [e.kind, e.segments.join("."), e.value]),
      [["damaged", "bodies.0.placements.0.place", 77]],
    );

    const badTimes = {
      ...motion,
      curves: motion.curves.map((curve, idx) =>
        idx === 0 ? { ...curve, times: Float64Array.of(2, 0) } : curve,
      ),
    };
    const badTimesErrors = refuse(writeUnchecked({ motion: badTimes, report }));
    assert.ok(badTimesErrors.some((e) => e.kind === "damaged" && e.segments[0] === "curves" && e.segments[1] === 0));

    // Individual report identity mismatches (`report.motion` alone, `report.staging` alone).
    assert.deepEqual(
      refuse(writeUnchecked({ motion, report: { ...report, motion: "wrong-digest" } })).map((e) => [e.kind, ...e.segments]),
      [["damaged", "report", "motion"]],
    );
    assert.deepEqual(
      refuse(writeUnchecked({ motion, report: { ...report, staging: "wrong-staging" } })).map((e) => [e.kind, ...e.segments]),
      [["damaged", "report", "staging"]],
    );

    // A length that is negative, fractional, or one byte beside that of the payload.
    // Reseal ONLY the header digest (bytes 112..144) so the invalid length at byte 72 reaches readStored's length check.
    const validBytes: Uint8Array = store();
    const payload: number = validBytes.length - 144;
    for (const badLength of [-1, 12.5, payload - 1, payload + 1]) {
      const mutated: Uint8Array = validBytes.slice();
      new DataView(mutated.buffer, mutated.byteOffset, mutated.byteLength).setFloat64(72, badLength, true);
      mutated.set(createHash("sha256").update(mutated.subarray(0, 112)).digest(), 112);
      const [err] = refuse(mutated);
      assert.equal(err?.kind, "damaged");
      assert.deepEqual(err?.segments, ["bytes", 72]);
    }
  });

  test("round-trips exact store->load->store bytes for offset views and cut cords, and rejects nested-list bombs structurally (Item 17)", (): void => {
    // Offset view inside a larger buffer produces identical store->load->store bytes.
    const baseBytes: Uint8Array = store(SLIDING_COMPILATION);
    const padded = new Uint8Array(baseBytes.length + 37).fill(0xaa);
    padded.set(baseBytes, 19);
    const loadedOffset = load(padded.subarray(19, 19 + baseBytes.length));
    assert.deepEqual(store(loadedOffset), baseBytes);

    // Cut cord compilation preserves exact store->load->store bytes through an offset view.
    const cutCompilation: IAutoMovieStagingCompilation = createCutCordCompilation();
    const cutBytes: Uint8Array = store(cutCompilation);
    const cutPadded = new Uint8Array(cutBytes.length + 25).fill(0x55);
    cutPadded.set(cutBytes, 11);
    const loadedCut = load(cutPadded.subarray(11, 11 + cutBytes.length));
    assert.deepEqual(loadedCut, cutCompilation);
    assert.deepEqual(store(loadedCut), cutBytes);

    // Structural bomb check: nested lists claiming huge counts (both 64 KiB and 1e15) refuse deterministically at byte 144.
    for (const claimed of [65536, 1e15]) {
      const bomb = new Uint8Array(144 + 4096).fill(255);
      bomb.set(baseBytes.subarray(0, 144));
      const view = new DataView(bomb.buffer);
      for (let i: number = 0; i < 64; ++i) {
        const at: number = 144 + 9 * i;
        bomb[at] = 7;
        view.setFloat64(at + 1, claimed, true);
      }
      const [err] = refuse(sealStored(bomb));
      assert.equal(err?.kind, "damaged");
      assert.deepEqual(err?.segments, ["bytes", 144]);
    }
  });
});
