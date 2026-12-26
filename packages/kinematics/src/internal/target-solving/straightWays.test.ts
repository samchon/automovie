import type {
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

const { distance } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

interface IDrawn {
  /** Where the end is at even seconds from the first to the last. */
  readonly places: readonly IAutoMovieVector3[];
  readonly told: readonly IPasses.IFinding[];
}

const STEPS: number = 97;

/** An arm of two hinges about +Y, each a metre long, goes from +X beside its root to another place. */
const draw = (straight: number | undefined, to: IAutoMovieVector3): IDrawn => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("end"), onBody("arm", "tip"), to);
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "draws", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 60), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 2), straight === undefined ? goal : { ...goal, approach: { straight } }],
  };
  return withTimed(staging, (timed: ITimed): IDrawn => {
    const told: IPasses.IFinding[] = [];
    const start: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
    const { movement } = leadTargets({ ...timed, passes: { ...timed.passes, tell: (finding) => void told.push(finding) } }, start, 0);
    const tip = timed.staging.statements.at(-1)!.frames[1]!;
    return {
      told: told.filter(({ segments }) => segments.includes("straight")),
      places: Array.from({ length: STEPS + 1 }, (_, index) =>
        valueOf(frameMotion(timed, movement.pieces, [tip], (2 * index) / STEPS, index === 0 ? "right" : "left"))[0]!.at.position),
    };
  });
};

/** How far a place lies along and beside the line between both ends of a way. */
const onLine = (places: readonly IAutoMovieVector3[], { x, z }: IAutoMovieVector3): readonly [along: number, beside: number] => {
  const [from, to] = [places[0]!, places.at(-1)!];
  const [wayX, wayZ] = [to.x - from.x, to.z - from.z];
  const size: number = Math.sqrt(wayX * wayX + wayZ * wayZ);
  return [((x - from.x) * wayX + (z - from.z) * wayZ) / size, ((x - from.x) * wayZ - (z - from.z) * wayX) / size];
};

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1.2 };

describe("A way that is straight in space", (): void => {
  for (const to of [AHEAD, { x: -0.6, y: 0, z: 1.5 }])
    for (const straight of [0.5, 1])
      test(`the end keeps a share of ${straight} of the line to ${to.x}, ${to.z} at every second`, (): void => {
        const plain: IDrawn = draw(undefined, to);
        const { places, told } = draw(straight, to);
        assert.deepEqual(told, []);
        let done: number = 0;
        for (const [index, place] of places.entries()) {
          const [along, beside] = onLine(places, place);
          const [, bowed] = onLine(plain.places, plain.places[index]!);
          // The pose and the way between two poses may each miss by the tolerance.
          assert.ok(Math.abs(beside - (1 - straight) * bowed) <= 2 * distance, `${beside} m beside the line at step ${index}, ${bowed} without a share`);
          assert.ok(along >= done - 2 * distance, `it goes back to ${along} m from ${done} m at step ${index}`);
          done = Math.max(done, along);
        }
      });

  test("a way that asks for nothing, or that is straight already, stays as it is", (): void => {
    const plain: IDrawn = draw(undefined, AHEAD);
    assert.deepEqual(draw(0, AHEAD), plain);
    // Its end stays where it is.
    const there: IAutoMovieVector3 = { x: Math.sqrt(3), y: 0, z: 0 };
    assert.deepEqual(draw(1, there), draw(undefined, there));
  });

  test("a line that no pose keeps is told once, with the metres and the second at which it is left farthest", (): void => {
    // Both hinges end at 170 degrees, so the end comes no nearer to the root than 2 sin 5 degrees.
    const { places, told } = draw(1, { x: -Math.sqrt(3), y: 0, z: 0 });
    assert.equal(told.length, 1);
    const [{ kind, segments, value, reason }] = told as readonly [IPasses.IFinding];
    assert.equal(kind, "missed");
    assert.deepEqual(segments.slice(-2), ["approach", "straight"]);
    const least: number = 2 * 0.08715574274765817;
    assert.ok(typeof value === "number" && value >= least - 2 * distance, `${String(value)} m, and at least ${least} m are missed`);
    assert.match(reason ?? "", /at \d+(\.\d+)? s/);
    const seen: number = Math.max(...places.map((place) => Math.abs(onLine(places, place)[1])));
    assert.ok(seen <= value * 1.1, `${seen} m beside the line, and ${value} m are told`);
  });
});
