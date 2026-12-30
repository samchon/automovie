import type { IAutoMovieStagingCompilation } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieCompiler, AutoMovieCompilerMotionLayout, AutoMovieCompilerMotionLoading, AutoMovieCompilerMotionStoring } from "../index";
import { describeLayout } from "../internal/motion-archive/describeLayout";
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
  test("distinguishes lone surrogates from each other and replacement text in program identities", () => {
    const identities = ["\ud800", "\udc00", "\ufffd", "\ud800\udc00", "\\ud800"];
    for (const identity of identities) {
      const stored = AutoMovieCompilerMotionStoring.store({ compilation: SLIDING_COMPILATION, identity });
      assert.ok(stored.success);
      const loaded = AutoMovieCompilerMotionLoading.load({ bytes: stored.value, identity });
      assert.ok(loaded.success);
      assert.deepEqual(loaded.value, SLIDING_COMPILATION);
      for (const other of identities) {
        if (other === identity) continue;
        const finding: ReturnType<typeof refuse>[number] = refuse(stored.value, other)[0]!;
        assert.deepEqual([finding.kind, ...finding.segments], ["unsupported", "bytes", 40]);
      }
    }
  });

  test("retires ambiguous legacy identity bytes and their program keys only", () => {
    const legacy = store();
    legacy.set(createHash("sha256").update("\ud800", "utf8").digest(), 40);
    const bytes = sealStored(legacy);
    for (const identity of ["\ud800", "\udc00", "\ufffd", "one", "\ud800\udc00"]) {
      const previous = AutoMovieCompiler.digest(["staged-motion", describeLayout(), identity]);
      const layout = AutoMovieCompilerMotionLayout.read({ identity });
      assert.ok(layout.success);
      if (identity === "one" || identity === "\ud800\udc00") {
        assert.equal(layout.value, previous);
        continue;
      }
      const finding: ReturnType<typeof refuse>[number] = refuse(bytes, identity)[0]!;
      assert.deepEqual([finding.kind, ...finding.segments], ["unsupported", "bytes", 40]);
      assert.notEqual(layout.value, previous);
    }
  });

  /** Bytes with one bit turned. */
  const damage = (bytes: Uint8Array, place: number, bit: number = 1): Uint8Array => {
    const damaged: Uint8Array = bytes.slice();
    damaged[place] = damaged[place]! ^ bit;
    return damaged;
  };

  test("what is read equals what was stored", (): void => {
    assert.deepEqual(load(store()), SLIDING_COMPILATION);
  });

  test("a report comes back with its corrections and comfort, and an empty list is told from one that nobody asked for", (): void => {
    const reported: IAutoMovieStagingCompilation = createReportedCompilation();
    const requested: IAutoMovieStagingCompilation["report"] = {
      ...SLIDING_COMPILATION.report,
      asked: ["near", "corrections", "comfort"],
      corrections: [],
      comfort: [],
    };
    for (const compilation of [reported, { ...SLIDING_COMPILATION, report: requested }]) {
      const bytes: Uint8Array = store(compilation);
      assert.deepEqual(load(bytes), compilation);
      assert.deepEqual(store(load(bytes)), bytes);
    }
  });

  test("a motion without length is read like any other", (): void => {
    assert.deepEqual(load(store(slidingUntil(0))), slidingUntil(0));
  });

  test("a cord that is cut and a way that repeats are read like any other", (): void => {
    assert.deepEqual(load(store(createCutCordCompilation())), createCutCordCompilation());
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

  test("halves of two motions and a wrong length in the header are refused", (): void => {
    const { motion, report } = SLIDING_COMPILATION;
    const placesOf = (wrong: Partial<IAutoMovieStagingCompilation["report"]>): readonly (readonly (string | number)[])[] => {
      // It writes without a check, so it stands for a program with a fault.
      const written = writeStored({ compilation: { motion, report: { ...report, ...wrong } }, identity: "one" });
      assert.ok(written.success);
      return refuse(written.value).map(({ kind, segments }) => [kind, ...segments]);
    };
    assert.deepEqual(placesOf({ motion: "another" }), [["damaged", "report", "motion"]]);
    assert.deepEqual(placesOf({ staging: "walk" }), [["damaged", "report", "staging"]]);
    assert.deepEqual(placesOf({ motion: "another", staging: "walk" }), [["damaged", "report", "motion"], ["damaged", "report", "staging"]]);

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
