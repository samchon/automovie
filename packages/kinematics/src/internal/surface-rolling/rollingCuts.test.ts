import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { rollingCuts } from "./rollingCuts";

const frame = { type: "fixed", body: 0, link: 1, site: -1, transform: TRIAL_ORIGIN } as const;
const pair = { flat: { ...frame, body: -1, link: -1 }, round: frame };

function wheel(times: Float64Array, count: number) {
  const duration = times[times.length - 1]! - times[0]!;
  const end = times[0]! + duration * count;
  const { staging } = relateBodies({
    end, bodies: [{ rig: drawChain("wheel", [{ length: 1 }]) }], relations: [],
  });
  const coefficients = new Float64Array(4 * (times.length - 1));
  for (let i = 0; i + 1 < times.length; ++i) coefficients.set([times[i]!, 1, 0, 0], 4 * i);
  const turn: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times, coefficients,
    repeats: { count, rise: Float64Array.of(duration) },
  };
  const piece: IAutoMovieResolvedPieces = {
    body: 0, holder: -1, interval: { start: 0, end }, place: null, attitude: null,
    coordinates: [turn], still: Float64Array.of(0),
  };
  return { staging, piece, turn, end };
}

test("rolling uses the previous end at a rounded seam and visits only the requested passes", () => {
  for (const count of [32, 64]) {
    const times = Float64Array.of(0.1, 0.15, 0.3);
    const { staging, piece, turn, end } = wheel(times, count);
    let reads = 0;
    const measured = { ...turn, times: new Proxy(times, {
      get(target, key) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, target);
      },
    }) };
    const passes = Array.from({ length: count }, (_, i) =>
      Array.from(times, (time) => time + i * (0.3 - 0.1)));
    const all = passes.flatMap((one, i) => i === 0 ? one : one.slice(1));
    const start = end - 0.36;
    const expected = [start, ...all.filter((time) => start < time && time < end), end];
    const found = rollingCuts(staging, [{ ...piece, coordinates: [measured] }], pair, { start, end });
    assert.deepEqual(found, expected);
    assert.ok(reads > 0 && reads <= 96, JSON.stringify({ count, reads }));
    const seam = passes[count - 2]![2]!;
    assert.deepEqual(rollingCuts(staging, [piece], pair, { start: seam, end: seam }), [seam]);
  }
});

test("a long rolling interval returns all cuts without an argument per knot", () => {
  const count = 131072;
  const { staging, piece, end } = wheel(Float64Array.of(0, 1), count);
  const cuts = rollingCuts(staging, [piece], pair, { start: 0, end });
  assert.ok(typeof cuts !== "string");
  assert.equal(cuts.length, count + 1);
  for (let i = 0; i <= count; ++i) assert.equal(cuts[i], i);
});
