import type { IAutoMovieStagingCompilation } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { slidingUntil } from "../internal/test/slidingUntil";
import { AutoMovieCompilerMotionStoring } from "./AutoMovieCompilerMotionStoring";

describe("Storing a motion", (): void => {
  const write = (compilation: IAutoMovieStagingCompilation, identity: string = "one"): Uint8Array => {
    const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity });
    assert.ok(stored.success);
    return stored.value;
  };
  const refuse = (compilation: IAutoMovieStagingCompilation, maximumBytes?: number) => {
    const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity: "one", ...(maximumBytes === undefined ? {} : { maximumBytes }) });
    assert.ok(!stored.success);
    assert.equal(stored.value, null);
    return stored.errors.map((error) => ({ kind: error.kind, path: error.segments.join("."), value: error.value }));
  };
  /** A report that holds a function, which no byte can stand for. */
  const LIVE: IAutoMovieStagingCompilation = {
    ...SLIDING_COMPILATION,
    report: { ...SLIDING_COMPILATION.report, live: (): void => {} } as IAutoMovieStagingCompilation["report"],
  };

  test("equal motions give equal bytes, and another program gives others", (): void => {
    assert.deepEqual(write(SLIDING_COMPILATION), write(SLIDING_COMPILATION));
    assert.notDeepEqual(write(SLIDING_COMPILATION), write(SLIDING_COMPILATION, "two"));
  });

  test("each field of the header stands at its place", (): void => {
    const bytes: Uint8Array = write(SLIDING_COMPILATION);
    const digest = (begin: number, end: number): Uint8Array =>
      new Uint8Array(createHash("sha256").update(bytes.subarray(begin, end)).digest());
    assert.equal(String.fromCharCode(...bytes.subarray(0, 8)), "AMMOTION");
    assert.deepEqual(bytes.slice(40, 72), new Uint8Array(createHash("sha256").update("one", "utf8").digest()));
    assert.equal(new DataView(bytes.buffer, bytes.byteOffset).getFloat64(72, true), bytes.length - 144);
    assert.deepEqual(bytes.slice(80, 112), digest(144, bytes.length));
    assert.deepEqual(bytes.slice(112, 144), digest(0, 112));
  });

  test("the order of the fields does not count", (): void => {
    const turn = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(turn);
      if (value === null || typeof value !== "object" || ArrayBuffer.isView(value)) return value;
      return Object.fromEntries(Object.entries(value).reverse().map(([key, member]) => [key, turn(member)]));
    };
    assert.deepEqual(write(turn(SLIDING_COMPILATION) as IAutoMovieStagingCompilation), write(SLIDING_COMPILATION));
  });

  test("a limit is kept to the byte", (): void => {
    const size: number = write(SLIDING_COMPILATION).length;
    const exact = AutoMovieCompilerMotionStoring.store({ compilation: SLIDING_COMPILATION, identity: "one", maximumBytes: size });
    assert.ok(exact.success);
    assert.equal(exact.value.length, size);
    assert.deepEqual(refuse(SLIDING_COMPILATION, size - 1), [{ kind: "budget", path: "maximumBytes", value: size }]);
    assert.equal(refuse(SLIDING_COMPILATION, 0)[0]!.kind, "budget");
  });

  test("a limit that the arrays alone exceed is refused before anything is encoded", (): void => {
    // 2 and 12 numbers, 2 and 16 numbers of 8 bytes, and one number of 4 bytes.
    assert.deepEqual(refuse(LIVE, 200), [{ kind: "budget", path: "maximumBytes", value: 144 + 32 * 8 + 4 }]);
  });

  test("what is no plain value is refused", (): void => {
    assert.deepEqual(refuse(LIVE), [{ kind: "unsupported", path: "", value: null }]);
  });

  test("nothing is written that could not be read", (): void => {
    const { motion, report } = SLIDING_COMPILATION;
    const bodies = motion.bodies.map((body) => ({ ...body, placements: body.placements.map((placement) => ({ ...placement, place: 99 })) }));
    assert.deepEqual(refuse({ motion: { ...motion, bodies }, report: { ...report, motion: "another" } }), [
      { kind: "damaged", path: "bodies.0.placements.0.place", value: 99 },
      { kind: "damaged", path: "report.motion", value: "another" },
    ]);
  });

  test("the length of a motion costs no bytes", (): void => {
    assert.equal(write(slidingUntil(1000)).length, write(slidingUntil(10)).length);
  });
});
