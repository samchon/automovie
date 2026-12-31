import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carryMotion } from "../test/carryMotion";
import { readMotionState } from "./readMotionState";

/** A curve that stands at some numbers over the whole motion. */
const standing = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
  kind, width: values.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, 3),
  coefficients: Float64Array.from(values.flatMap((one) => [one, 0, 0, 0])),
});

/** What a separate reading of one curve gives. */
const readAlone = (curve: IAutoMovieStagedCurve, second: number, side: AutoMovieCompilerSide): Float64Array => {
  const out = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, out);
  return out;
};

const same = (actual: Float64Array, expected: Float64Array, label: string): void => {
  assert.equal(actual.length, expected.length, label);
  // It owns its numbers alone, so nothing that is played later can change them.
  assert.equal(actual.buffer.byteLength, actual.byteLength, label);
  for (const [index, one] of expected.entries()) assert.ok(Object.is(actual[index], one), `${label}[${index}]: ${actual[index]} instead of ${one}`);
};

test("a held root hands on the terminal value only on the outgoing side", () => {
  const base = carryMotion();
  const curves = base.curves.slice();
  const place = base.bodies[3]!.placements[0]!.place;
  const terminal = Float64Array.of(7, 8, 9);
  curves[place] = {
    ...standing("place", [1, 2, 3]), times: Float64Array.of(0, 2), terminal,
  };
  const motion = { ...base, curves };
  for (const side of ["left", "right"] as const) {
    const state = readMotionState({ motion, second: 2, side });
    assert.ok(state.success);
    assert.deepEqual(state.value.bodies[3]!.held!.place, side === "right" ? terminal : Float64Array.of(1, 2, 3));
  }
});

test("a held root hands on the bits of its curves without reading them again", () => {
  const original = carryMotion();
  const moving = original.curves.find(({ kind }) => kind === "place")!;
  // At 0.5 s of pass 0, (-0 + 0 * -1) + (0 * -0.2) produces -0 on a repeating cubic.
  const negativePlace: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0.5, 3),
    coefficients: Float64Array.of(-0, -1, 0, 0, 1.5, 0, 0, 0, 0, 0, 0, 0),
    repeats: { count: 2, rise: Float64Array.of(-0.2, 0, 0) },
  };
  const negativeAttitude: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0.5, 3),
    coefficients: Float64Array.of(-0, -1, 0, 0, 0.3, 0, 0, 0, -0.7, 0, 0, 0, 0.2, 0, 0, 0),
    repeats: { count: 2, rise: Float64Array.of(-0.2, 0, 0, 0) },
  };
  const curves = [
    ...original.curves,
    standing("scalar", [0.25]),
    standing("place", [-0, 1.5, 0]),
    standing("attitude", [-0, 0.3, -0.7, 0.2]),
    { ...moving, times: moving.times.map((one) => one / 4), repeats: { count: 4, rise: Float64Array.of(0.1, -0.2, 0) } },
    negativePlace,
    negativeAttitude,
  ];
  const [lead, still, turned, again, negPlace, negAttitude] = [6, 5, 4, 3, 2, 1].map((back) => curves.length - back) as [
    number, number, number, number, number, number,
  ];
  const motions = [
    { ...original, curves },
    {
      ...original, curves,
      bodies: original.bodies.map((body, number) => ({
        ...body, placements: body.placements.map((one) => one.type !== "held" ? one
          : number === 1 ? { ...one, place: still, attitude: turned } : { ...one, place: again }),
      })),
    },
    {
      ...original, curves,
      bodies: original.bodies.map((body, number) => ({
        ...body, placements: body.placements.map((one) => one.type !== "held" ? one
          : number === 1 ? { ...one, place: negPlace, attitude: negAttitude } : one),
      })),
    },
  ];
  for (const [motionIndex, motion] of motions.entries())
    for (const [second, side, held] of [
      [0.5, "right", [1, 3]], [1, "left", [1, 3]], [1, "right", [1, 2, 3]], [1.37, "right", [1, 2, 3]], [2, "left", [1, 2, 3]], [2.5, "left", [1, 3]],
    ] as const)
      for (const leads of [false, true]) {
        // Whoever reads a curve, for the playing or on its own, first asks it for its coefficients.
        const reads: number[] = curves.map(() => 0);
        const state = readMotionState({
          second, side,
          motion: {
            ...motion,
            curves: curves.map(({ coefficients, ...curve }, number) => ({
              ...curve, get coefficients() { reads[number]! += 1; return coefficients; },
            })),
            relations: motion.relations.map((one) => leads ? { ...one, lead } : one),
          },
        });
        assert.ok(state.success);
        assert.deepEqual(state.value.relations.map((one) => one.lead), [leads ? 0.25 : 1]);
        assert.deepEqual(state.value.bodies.flatMap((one, number) => one.held ? [number] : []), held);
        // No body is played by the curve of a lead, so that one is read by itself.
        assert.equal(reads[lead], leads ? 1 : 0);
        for (const number of held) {
          const placement = motion.bodies[number]!.placements.find(({ type, interval }) =>
            type === "held" && interval.start <= second && second <= interval.end)!;
          const { place, attitude } = state.value.bodies[number]!.held!;
          if (second === 0.5 && number === 1 && motionIndex === 1) {
            assert.ok(Object.is(place[0], 0));
            assert.ok(Object.is(attitude[0], 0));
          }
          if (second === 0.5 && number === 1 && motionIndex === 2) {
            assert.ok(Object.is(place[0], -0));
            assert.ok(Object.is(attitude[0], -0));
          }
          same(place, readAlone(curves[placement.place]!, second, side), `place of ${number} at ${second}`);
          const raw = readAlone(curves[placement.attitude]!, second, side);
          const length = Math.sqrt(raw.reduce((sum, one) => sum + one * one, 0));
          same(attitude, raw.map((one) => one / length), `attitude of ${number} at ${second}`);
          // Playing the body is the only reading.
          assert.deepEqual([reads[placement.place], reads[placement.attitude]], [1, 1], `readings for ${number} at ${second}`);
        }
      }
});

test("a continuation numbers its holds on the requested side of each cut", () => {
  const original = carryMotion();
  const relation = original.relations[0]!;
  const motion = {
    ...original,
    relations: [{ ...relation, interval: { start: 0, end: 0.25 } }, relation],
    bodies: original.bodies.map((body) => ({
      ...body, placements: body.placements.map((one) => one.type === "held" ? { ...one, relation: 1 } : one),
    })),
  };
  for (const [second, side, active] of [
    [0.25, "left", false], [0.5, "left", false], [0.5, "right", true],
    [2.5, "left", true], [2.5, "right", false], [2.75, "left", false],
  ] as const) {
    const state = readMotionState({ motion, second, side });
    assert.equal(state.success, active);
    for (const i of [1, 3]) {
      const body = state.value.bodies[i]!;
      assert.equal(body.sample.type, "present");
      assert.equal(body.held?.relation ?? null, active ? 0 : null);
    }
    if (!state.success)
      assert.deepEqual(state.errors.map(({ kind, segments, value }) => [kind, segments, value]),
        [1, 3].map((body) => ["damaged", ["motion", "bodies", body, "placements", 0, "relation"], 1]));
  }
});
