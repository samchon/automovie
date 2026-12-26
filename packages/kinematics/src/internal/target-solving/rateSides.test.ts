import type {
  IAutoMovieDirections,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { rateSides } from "./rateSides";
import { solveSecond } from "./solveSecond";

const HALF: number = 0.5;
const HEIGHT: number = Math.sqrt(3);
const LIFE = { start: 0, end: 1 };
const OPEN = { type: "open" } as const;
const key = (moment: string, value: number, rate: number) => ({ at: atMoment(moment), value, rate });

/** The tip of an arm is where the world has it, at a place along X and at one height. */
const holds = (id: string, from: string, to: string, x: IAutoMovieDirections["x"]): IAutoMovieStagingStatement => ({
  type: "relation", id, during: spanOf(atMoment(from), atMoment(to)), meet: "frames", a: TRIAL_WORLD, b: onBody("arm", "tip"),
  hold: { x, y: OPEN, z: { type: "held", value: HEIGHT }, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
});
/** It goes along X by a metre a second and is at 0 after half a second. */
const GOES: IAutoMovieStagingStatement = holds("goes", "begin", "half", { type: "held", value: { keys: [key("begin", -HALF, 1), key("half", 0, 1)] } });
const STANDS: IAutoMovieStagingStatement = holds("stands", "half", "end", { type: "held", value: 0 });

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The second at which the statements meet, on an arm that stands bent with its tip there. */
function solve(statements: readonly IAutoMovieStagingStatement[], rate: readonly [left: number, right: number] = [0, 0]): ISolvedKnot {
  return withTimed({
    ...TRIAL_SETTING, id: "sides", end: atMoment("end"), bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)],
    statements: [momentAt("begin", 0), momentAt("half", HALF), momentAt("end", 1), ...statements],
  }, (timed) => {
    const [left, right] = rate;
    const pieces = [{
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), still: Float64Array.of(-30, 60),
      coordinates: [left === right ? null : {
        kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, HALF, 1), coefficients: Float64Array.of(-30 - left * HALF, left, 0, 0, -30, right, 0, 0),
      }, null],
    }];
    const asked = { unit: "test/half", pieces, open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], solved: [] };
    return valueOf(rateSides(timed, asked, valueOf(solveSecond(timed, { ...asked, second: HALF, stated: () => true }))));
  });
}
const ratesOf = ({ pose, before }: ISolvedKnot): readonly (readonly number[])[] => [before ?? pose, pose].map(({ bodies }) => Array.from(bodies[0]!.rates!));

describe("The rates on both sides of a second", (): void => {
  // Both parts of the arm lean by 30 degrees, one to each side. So a turn of the first hinge alone moves
  // the tip along X, by the height for each radian.
  const speed: number = 180 / Math.PI / HEIGHT;
  const exact: number = 1e-3 * speed;

  test("what goes until then and stands from then on has one place and two rates", (): void => {
    const knot: ISolvedKnot = solve([GOES, STANDS]);
    const [before, after] = ratesOf(knot);
    near(before![0]!, speed, exact, "the first hinge before");
    near(before![1]!, 0, exact, "the second hinge before");
    after!.forEach((rate) => near(rate, 0, exact, "a hinge behind"));
    assert.deepEqual(knot.before!.bodies[0]!.values, knot.pose.bodies[0]!.values);
  });

  test("one rate serves both where one side asks for nothing of its own", (): void => {
    const alone: ISolvedKnot = solve([GOES]);
    assert.equal(alone.before, undefined);
    near(ratesOf(alone)[1]![0]!, speed, exact, "the hinge goes on");
    const rests: ISolvedKnot = solve([holds("rests", "begin", "half", { type: "held", value: 0 }), STANDS]);
    ratesOf(rests).flat().forEach((rate) => near(rate, 0, exact, "a hinge at rest"));
  });

  test("a jump of the movement below stays as it is", (): void => {
    const [before, after] = ratesOf(solve([], [20, -10]));
    near(before![0]!, 20, 1e-9, "the rate before the blow");
    near(after![0]!, -10, 1e-9, "the rate behind it");
  });

  test("an asymmetric contact release into a continuing base resets the free side to the base rate without bending the pose", (): void => {
    const base: IAutoMovieStagingStatement = {
      type: "base",
      id: "swing",
      body: "arm",
      during: spanOf(atMoment("begin"), atMoment("end")),
      keys: [
        { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: -30 }] },
        { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: -30 }] },
      ],
      pace: { type: "keyed" },
    };
    const knot: ISolvedKnot = solve([GOES, base], [0, 0]);
    const [before, after] = ratesOf(knot);
    near(before![0]!, speed, exact, "stance side keeps contact velocity");
    near(before![1]!, 0, exact, "stance side keeps second hinge velocity");
    near(after![0]!, 0, exact, "released side follows continuing base rate");
    near(after![1]!, 0, exact, "released side second hinge follows base rate");
    assert.deepEqual(knot.before!.bodies[0]!.values, knot.pose.bodies[0]!.values);
  });
});
