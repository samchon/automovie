import type { IAutoMovieStagingCompilation } from "@automovie/interface";
import { AutoMovieKinematicsMotionChecking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writeStored } from "../internal/motion-archive/writeStored";
import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { createCutCordCompilation } from "../internal/test/createCutCordCompilation";
import { sealStored } from "../internal/test/sealStored";
import { slidingUntil } from "../internal/test/slidingUntil";
import { AutoMovieCompilerMotionLoading } from "./AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "./AutoMovieCompilerMotionStoring";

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

  test("a changed payload with a right digest ends in a value or in findings", (): void => {
    const bytes: Uint8Array = store();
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
      assert.ok(loaded.success || loaded.errors.length > 0);
    }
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
});
