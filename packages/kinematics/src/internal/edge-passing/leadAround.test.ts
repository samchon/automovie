import type {
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { boxesOfBodies } from "./boxesOfBodies";
import { leadAround } from "./leadAround";
import { listPairs } from "./listPairs";
import { measureClearance } from "./measureClearance";

const HALF = { x: 0.1, y: 0.1, z: 0.1 };
const GAP: number = 0.02;

/** A pad that slides along Z and across it below a beam without a solid. */
const GANTRY: IAutoMovieRig = {
  type: "rig", id: "gantry", materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "beam", mass: null, solids: [] },
    { id: "pad", mass: null, solids: [{ kind: "box", id: "padSolid", material: "surface", halfExtents: HALF, transform: TRIAL_ORIGIN }] },
  ],
  joints: [{
    id: "slide", parent: "beam", child: "pad", frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [
        { id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -5, most: 5 }, rest: 0 },
        { id: "across", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -2, most: 2 }, rest: 0 },
      ],
    },
  }],
  sites: [],
};

const CLEAR: IAutoMovieStagingStatement = {
  type: "meeting", id: "apart", during: spanOf(atMoment("begin"), atMoment("end")),
  a: { bodies: ["gantry"] }, b: { bodies: ["post"] }, law: { type: "clear", margin: GAP },
};

/** The pad is led from -1 m to a place past or at a post that stands at the origin, beside its middle by `across`. */
const stage = (
  to: number, clearance: IAutoMovieStaging["clearance"], more: readonly IAutoMovieStagingStatement[] = [], across: number = 0.01,
): IAutoMovieStaging => {
  const key = (at: string, along: number) =>
    ({ at: atMoment(at), values: [{ of: "slide", axis: "along", value: along }, { of: "slide", axis: "across", value: across }] });
  return {
    ...TRIAL_SETTING, id: "passes", end: atMoment("end"), clearance,
    bodies: [placeBody("post", createBlockRig({ id: "post", half: HALF, mass: null, sites: [] }), {}, true), placeBody("gantry", GANTRY, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      baseOf("goes", "gantry", spanOf(atMoment("begin"), atMoment("end")), [key("begin", -1), key("end", to)]),
      ...more,
    ],
  };
};

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

interface ILed {
  readonly before: IMovement;
  readonly after: IMovement;

  /** How many times come too near in a movement. */
  readonly breaches: (movement: IMovement) => number;

  /** Both slides at a second. */
  readonly slides: (movement: IMovement, second: number) => Float64Array;
}

const lead = (staging: IAutoMovieStaging, work: (led: ILed) => void): void =>
  withTimed(staging, (timed: ITimed) => {
    const before: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
    const body: number = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
    work({
      before,
      after: valueOf(leadAround(timed, before, step, [], null)).movement,
      breaches: (movement) =>
        measureClearance(timed, movement, step, null).value!.measured.filter(({ away, clearance }) => away && clearance.answer === "below").length,
      slides: ({ pieces }, second) =>
        valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [body], second, side: "left" })).bodies[0]!.values,
    });
  });

test.each([1, 32, 64])("boxes read the owners of %i interleaved pieces once", (count) => {
  withTimed(stage(1, null), (timed) => {
    const initial = valueOf(layBase(timed)).pieces.find(({ body }) => body === 0)!;
    let owners = 0;
    const pieces = Array.from({ length: count }, (_, index) => ({
      ...initial,
      get body() { ++owners; return count - 1 - index; },
    }));
    const boxOf = boxesOfBodies({
      ...timed, staging: { ...timed.staging, bodies: Array.from({ length: count }, () => timed.staging.bodies[0]!) },
    }, pieces);
    assert.equal(owners, 0);
    const first = boxOf(0);
    assert.ok(first.boxes.length >= 6 && first.boxes.every(Number.isFinite));
    for (const index of pieces.keys()) assert.deepEqual(boxOf(index), first);
    assert.equal(owners, count);
    first.boxes[0] = Infinity;
    assert.ok(Number.isFinite(boxOf(0).boxes[0]));
  });
});

describe("The way around what comes too near", (): void => {
  test("the same pad passes under two successive margins without borrowing the larger one", () => {
    const ask = (id: string, start: string, end: string, margin: number): IAutoMovieStagingStatement => ({
      type: "meeting", id, during: spanOf(atMoment(start), atMoment(end)),
      a: { bodies: ["gantry"] }, b: { bodies: ["post"] }, law: { type: "clear", margin },
    });
    withTimed(stage(1, null, [
      momentAt("change", 2), ask("first", "begin", "change", GAP), ask("last", "change", "end", 0.1),
    ]), (timed) => {
      const before: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      const body = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
      const step = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      const seen: number[][] = [];
      const after = valueOf(leadAround({
        ...timed,
        passes: { ...timed.passes, findWay(props) {
          for (const { until, pairs } of props.stages)
            for (const pair of pairs) seen.push([until, pair.gap]);
          return timed.passes.findWay(props);
        } },
      }, before, step, [], null)).movement;
      assert.ok(seen.some(([until, gap]) => until! <= 2 && gap === GAP));
      assert.ok(seen.some(([until, gap]) => until! > 2 && gap === 0.1));
      assert.ok(seen.every(([until, gap]) => gap === (until! <= 2 ? GAP : 0.1)));
      assert.ok(after.corrections.length > 0);
    });
  });

  for (const [name, staging] of [
    ["the gap that all pairs share", stage(1, { margin: GAP })],
    ["a statement that two bodies stay apart", stage(1, null, [CLEAR])],
  ] as const)
    test(`a pad that is led through a post goes past it, by ${name}`, (): void => {
      lead(staging, ({ before, after, breaches, slides }) => {
        assert.ok(breaches(before) > 0);
        assert.equal(breaches(after), 0);
        assert.ok(after.corrections.length > 0);
        assert.equal(after.gaps?.length, 1);
        // What is asked for at both ends stays.
        for (const second of [0, 4]) for (const axis of [0, 1]) near(slides(after, second)[axis]!, slides(before, second)[axis]!, 1e-6, `slide ${axis} at ${second} s`);
      });
    });

  test("a way that keeps its gap is left as it is", (): void => {
    lead(stage(-0.5, { margin: GAP }), ({ after }) => {
      assert.deepEqual(after.gaps, []);
      assert.deepEqual(after.corrections, []);
    });
  });

  for (const [name, to, more] of [["that needs no way is not measured", -0.5, 0], ["that was led around is measured", 1, 1]] as const)
    test(`a movement ${name} again before its first correction`, (): void => {
      withTimed(stage(to, { margin: GAP }), (declared: ITimed) => {
        let measured: number = 0;
        const timed: ITimed = {
          ...declared, passes: {
            ...declared.passes, measureClearances: (unit, props) => {
              ++measured;
              return declared.passes.measureClearances(unit, props);
            },
          },
        };
        const before: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
        const body: number = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
        const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
        const { movement, distances } = valueOf(leadAround(timed, before, step, [], null));
        assert.equal(measured, 1);
        const settled = valueOf(settleStep(timed, before, movement, step, [], () => ({ next: null, rounds: [] }), null, distances));
        assert.ok(settled.type === "settled");
        assert.equal(measured, 1 + more);
        assert.deepEqual(settled.look.distances.measured, measureClearance(timed, settled.movement, step, null).value!.measured);
      });
    });

  test("a pair that only a correction brings near is led around in the next round", (): void => {
    const [nearer, tolerance]: readonly [number, number] = [0.002, 0.001];
    const at = (across: number): IAutoMovieStaging => stage(1, { margin: GAP, tolerance }, [], across);
    const beside: number = 2 * HALF.x + GAP;
    withTimed(at(beside), (timed: ITimed) => withTimed(at(beside - nearer), (other: ITimed) => {
      const start: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      const body: number = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      const across = ({ pieces }: Pick<IMovement, "pieces">, second: number): number =>
        valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [body], second, side: "left" })).bodies[0]!.values[1]!;
      assert.deepEqual(valueOf(leadAround(timed, start, step, [], null)).movement.corrections, []);

      const look = measureClearance(timed, valueOf(layBase(other)), step, null).value!;
      const { gaps } = listPairs(timed, [], look, true);
      const { movement } = valueOf(leadAround(timed, start, step, gaps, null));
      const { worst } = look.measured.find(({ clearance }) => clearance.answer === "below")!.clearance;
      const shift: number = across(movement, worst!) - across(start, worst!);
      assert.ok(shift >= nearer - tolerance && shift <= 2 * nearer, `led away by ${shift} m`);
      for (const second of [0, 4]) near(across(movement, second), across(start, second), 1e-9, `across at ${second} s`);
    }));
  });

  test("where the pose that is asked for lies too near, no way leads around it", (): void => {
    lead(stage(0, { margin: GAP }), ({ before, after, breaches }) => {
      assert.ok(breaches(before) > 0);
      assert.deepEqual(after.gaps, []);
      assert.deepEqual(after.corrections, []);
    });
  });
});
