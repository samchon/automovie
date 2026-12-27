import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerMotionLoading } from "../../services/AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "../../services/AutoMovieCompilerMotionStoring";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { SLIDING_COMPILATION } from "../test/SLIDING_COMPILATION";
import { read } from "../test/read";
import { readJoin } from "./readJoin";
import { recordJoin } from "./recordJoin";

/** Each four ticks climb two ticks in x, then retreat three. The y clock runs steadily. */
function archive(pieces: number, passes: number, origin: number): IAutoMovieStagedMotion {
  const { motion, report } = SLIDING_COMPILATION;
  const tick = 1 / (pieces * passes);
  const times = new Float64Array(pieces + 1);
  const coefficients = new Float64Array(12 * pieces);
  for (let i = 0; i < pieces; ++i) {
    const pair = Math.floor(i / 2);
    const start = (4 * pair + i % 2) * tick;
    times[i] = start;
    coefficients.set([origin - pair * tick + (i % 2 ? 2 * tick : 0), i % 2 ? -1 : 2, 0, 0, start, 1], 12 * i);
  }
  times[pieces] = 2 / passes;
  const repeats = { count: passes, rise: Float64Array.of(-0.5 / passes, 2 / passes, 0) };
  const curves = motion.curves.map((curve) => curve.kind !== "place" ? curve : {
    ...curve, times, coefficients, repeats,
  });
  const digest = `slide-${pieces}-${passes}-${origin}`;
  const identity = "slider";
  const stored = AutoMovieCompilerMotionStoring.store({
    identity, compilation: { motion: { ...motion, digest, curves }, report: { ...report, motion: digest } },
  });
  assert.ok(stored.success);
  const loaded = AutoMovieCompilerMotionLoading.load({ bytes: stored.value, identity });
  assert.ok(loaded.success);
  assert.deepEqual(loaded.value.motion.curves, curves);
  return loaded.value.motion;
}

function playback(pieces: number, passes: number) {
  const db = createDatabase();
  const join = recordJoin(AutoMovieCompilerRecording.create({ registry: db }));
  const original = archive(pieces, passes, 1);
  const changed = archive(pieces, passes, 2);
  const tick = 1 / (pieces * passes);
  const ask = (motion: IAutoMovieStagedMotion, second: number, piece: number, x: number, speed: number, reuse = false) => {
    const work = { curves: 0, times: 0, coefficients: 0, views: 0 };
    // Follow borrowed views too. A scan or copy through a subarray costs as
    // much as one on the original, even if only the last piece survives.
    function watch(array: Float64Array, field: "times" | "coefficients", offset = 0): Float64Array {
      const visit = (index: number): void => {
        if (field === "coefficients") assert.equal(Math.floor((offset + index) / 12), piece);
        ++work[field];
      };
      const watched: Float64Array = new Proxy(array, {
        get(target, key) {
          if (key === "length") return target.length;
          if (key === "at") return (index: number) => {
            visit(index < 0 ? target.length + index : index);
            return target.at(index);
          };
          if (key === "subarray") return (start: number, end: number) => {
            const view = target.subarray(start, end);
            ++work.views;
            assert.ok(view.length <= (field === "times" ? 2 : 12));
            return watch(view, field, offset + (view.byteOffset - target.byteOffset) / target.BYTES_PER_ELEMENT);
          };
          if (key === "every") return (predicate: (value: number, index: number, array: Float64Array) => boolean) =>
            target.every((value, index) => {
              visit(index);
              return predicate(value, index, watched);
            });
          if (typeof key === "string" && /^\d+$/.test(key)) {
            visit(Number(key));
            return Reflect.get(target, key, target);
          }
          assert.fail(`Unbounded ${field} access via ${String(key)}`);
        },
      });
      return watched;
    }
    const curves = motion.curves.map((curve) => curve.kind !== "place" ? curve : {
      ...curve, times: watch(curve.times, "times"), coefficients: watch(curve.coefficients, "coefficients"),
    });
    const observed = { ...motion, get curves() { ++work.curves; return curves; } };
    const result = read(db, (context) => join(context, { motion: observed, second }));
    assert.deepEqual(result, readJoin({ motion, second }));
    const body = result.state!.bodies[0]!;
    assert.equal(body.rig, motion.bodies[0]!.rig);
    assert.ok(body.sample.type === "present" && body.sample.velocities);
    assert.equal(body.sample.frames[0], x);
    assert.equal(body.sample.frames[1], Math.min(second, 2));
    assert.equal(body.sample.velocities[0], speed);
    assert.deepEqual(result.findings.map(({ kind, segments, value }) => [kind, segments, value]),
      second > 2 ? [["range", ["continues", "second"], second]] : []);
    if (reuse) assert.deepEqual(work, { curves: 0, times: 0, coefficients: 0, views: 0 });
    else {
      // At most two pass checks, the endpoints and local origin, then
      // three clock reads per bisection. The first nonzero slope ends the still check.
      assert.ok(work.times > 0 && work.times <= 24 + 3 * Math.log2(pieces), JSON.stringify(work));
      assert.ok(work.coefficients > 0 && work.coefficients <= 12 + 3, JSON.stringify(work));
      assert.ok(work.views <= 2);
    }
    return result;
  };
  try {
    const last = pieces - 1;
    const first = ask(original, 1, last, 0.75, -1);
    const memory = db.memory();
    assert.ok(memory.retained > 0 && memory.peak >= memory.retained);
    ask(original, 1 + Number.EPSILON, 0, 0.75 + 2 * Number.EPSILON, 2);
    ask(original, 1 - 3 * tick, last - 1, 0.75 + 3 * tick, 2);
    ask(original, 1 - 2 * tick, last, 0.75 + 2 * tick, -1);
    ask(original, 0, 0, 1, 2);
    ask(original, 3, last, 0.5, -1);
    ask(original, 2, last, 0.5, -1);
    ask(original, 3, last, 0.5, -1, true);
    ask(changed, 1, last, 1.75, -1);
    assert.deepEqual(ask(structuredClone(original), 1, last, 0.75, -1, true), first);
    ask(changed, 1, last, 1.75, -1, true);
    return memory;
  } finally {
    db.close();
    assert.equal(db.memory().retained, 0);
  }
}

test("recorded joins borrow only the incoming piece of an archived repeat and retain no track", () => {
  const small = playback(32, 32);
  for (const larger of [playback(64, 32), playback(32, 64)]) {
    assert.ok(larger.retained <= small.retained);
    assert.ok(larger.peak <= small.peak);
  }
});

test("recorded joins without a digest follow an in-place edit and its undo", () => {
  let calls = 0;
  const db = createDatabase({ observe({ type, name }) {
    if (type === "execute" && name === "stagingCompilation.join") ++calls;
  } });
  const join = recordJoin(AutoMovieCompilerRecording.create({ registry: db }));
  const motion = { ...structuredClone(SLIDING_COMPILATION.motion), digest: "" };
  const at = () => read(db, (context) => join(context, { motion, second: 1 }));
  try {
    const first = at();
    for (const [speed, expected] of [[0.5, 1], [0.25, 2], [0.25, 2], [0.5, 2]] as const) {
      motion.curves[0]!.coefficients[1] = speed;
      const result = at();
      assert.deepEqual(result.findings, []);
      const sample = result.state!.bodies[0]!.sample;
      assert.ok(sample.type === "present" && sample.velocities);
      assert.equal(sample.frames[0], speed);
      assert.equal(sample.velocities[0], speed);
      assert.equal(calls, expected);
      if (speed === 0.5) assert.deepEqual(result, first);
    }
  } finally {
    db.close();
  }
});
