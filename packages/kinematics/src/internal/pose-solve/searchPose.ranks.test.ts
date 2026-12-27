import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingGoal, IAutoMovieStagingValue } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import type { ISolvedSteps } from "./ISolvedSteps";
import { comparePoses } from "./comparePoses";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";

/** The rounds that a moment of a movement gives to one pose. */
const ROUNDS: number = 20;
/** Metres between the joints of a leg. */
const THIGH: number = 0.375;
const SHANK: number = 0.5;
const STRONG: number = 100;
const WEAK: number = 1000;

interface ICase {
  readonly name: string;
  readonly body: stateBodies.IBody;

  /** Wishes that one pose meets together. */
  readonly strong: readonly IAutoMovieStagingGoal[];

  /** Wishes of a later rank. */
  readonly weak: readonly IAutoMovieStagingGoal[];

  /** Whether one pose meets the later ones as well. */
  readonly agrees: boolean;
  readonly masses?: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
}

/** A wish that one coordinate has a value, to one degree or one millimetre. */
function wishValue(body: string, { of, axis, value }: IAutoMovieStagingValue, tolerance: number): IAutoMovieStagingGoal {
  return {
    type: "goal", id: `${of}-${axis}`, rank: WEAK, when: { type: "moment", at: { type: "instant", id: "start" } },
    aim: { type: "measure", tolerance, within: { least: value, most: value }, measure: { type: "coordinate", coordinate: { body, of, axis } } },
  };
}

/**
 * Two legs under a leaning pelvis with stated hips and knees. With level ankles as well, the soles
 * would lean by `12 - 95 + 105 = 22` degrees, and they are pinned level.
 */
function squat(ankles: boolean): ICase {
  const values: readonly IAutoMovieStagingValue[] = ["left", "right"].flatMap((side) => [
    { of: `${side}Thigh`, axis: "x", value: -95 }, { of: `${side}Shank`, axis: "x", value: 105 }, ...(ankles ? [{ of: `${side}Foot`, axis: "x", value: 0 }] : []),
  ]);
  return {
    name: `two legs ${ankles ? "whose ankles disagree with" : "that agree with"} their soles`, agrees: !ankles,
    body: { rig: supportRig(), place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values },
    strong: ([["left", 0.125], ["right", -0.125]] as const).map(([side, x]) =>
      wishFrame({ id: side, rank: STRONG, of: onBody("pair", `${side}Foot`), hold: { x, y: 0.125, z: 0, turnX: 0, turnY: 0, turnZ: 0 } })),
    weak: [wishFrame({ id: "pitch", rank: WEAK, of: onBody("pair"), hold: { turnX: 12 } }), ...values.map((value) => wishValue("pair", value, 1))],
    // The outline of both soles, 0.1 m wide each.
    masses: [{
      bodies: Int32Array.of(0), centre: [null, null, null], velocity: null, rank: 300,
      edges: [
        { normal: { x: 1, y: 0, z: 0 }, most: 0.175 }, { normal: { x: -1, y: 0, z: 0 }, most: 0.175 },
        { normal: { x: 0, y: 0, z: 1 }, most: 0.2 }, { normal: { x: 0, y: 0, z: -1 }, most: 0.125 },
      ],
    }],
  };
}

/** Two slides in a row on one rail. Each stops after one metre, and the later wishes ask both to stay home. */
function rail(): ICase {
  const slide = { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 1 }, rest: 0 }] } as const;
  return {
    name: "a carriage between two stops", agrees: false,
    body: { rig: drawChain("rail", [{ length: 0.5, motion: slide }, { length: 0.5, motion: slide }]), fixed: true },
    strong: [wishFrame({ id: "tip", rank: STRONG, of: onBody("rail", "tip"), hold: { y: 2.75 } })],
    weak: ["joint-1", "joint-2"].map((of) => wishValue("rail", { of, axis: "along", value: 0 }, 0.001)),
  };
}

/**
 * Four legs on their hooves. One crouch is a pose of this body within the tolerances. The other asks
 * straight legs to swing apart, which would set the fore hooves `2 * 1.1 * sin(40) = 1.4` m from each
 * other along Z, where they stand side by side.
 */
function fourLegged(agrees: boolean): ICase {
  const hooves = [["fore-left", 0.2, 1.3], ["fore-right", -0.2, 1.3], ["hind-left", 0.2, -0.3], ["hind-right", -0.2, -0.3]] as const;
  const angles: Readonly<Record<string, readonly [number, number]>> = agrees
    ? { "fore-left": [-45, 90], "fore-right": [-45, 90], "hind-left": [20, -60], "hind-right": [20, -60] }
    : { "fore-left": [40, 0], "fore-right": [-40, 0], "hind-left": [0, 0], "hind-right": [0, 0] };
  const values: readonly IAutoMovieStagingValue[] = hooves.flatMap(([leg]) => [
    { of: `${leg}-upper`, axis: "swing", value: angles[leg]![0] }, { of: `${leg}-lower`, axis: "bend", value: angles[leg]![1] },
  ]);
  return {
    name: `four legs ${agrees ? "that agree with" : "whose swings disagree with"} their hooves`, agrees,
    body: { rig: FOUR_LEGGED_RIG, place: { position: { x: 0, y: 1.6, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values },
    strong: hooves.map(([leg, x, z]) => wishFrame({ id: leg, rank: STRONG, of: onBody("four-legged", `${leg}-hoof`), hold: { x, y: 0, z } })),
    weak: [wishFrame({ id: "level", rank: WEAK, of: onBody("four-legged"), hold: { turnX: agrees ? 10 : 0 } }), ...values.map((value) => wishValue("four-legged", value, 1))],
  };
}

/** State a case with the later wishes or without them. No value belongs to a base. */
function state({ body, strong, weak, masses = [] }: ICase, whole: boolean, rounds: number) {
  const asked = askPose(stateBodies({ bodies: [body], statements: [...strong, ...(whole ? weak : [])], tolerance: { angle: 1 } }), { masses, rounds });
  return stateProblem({ ...asked, habits: Int32Array.from(asked.costs.keys()), guess: asked.near });
}

const missed = ({ misses }: ISolvedSteps["state"]): string => misses.map(({ most }) => most.toPrecision(4)).join(" ");

// The soles and the balance leave the ankles no angle of 0, and nothing states where the pelvis is across them.
test("a leg that leans by nothing seen does not turn about its length where its ankle gives way", (): void => {
  const stated: ICase = squat(true);
  // The soles stand flat under a pelvis at rest: the angles of each leg cancel each other.
  const values: readonly IAutoMovieStagingValue[] = ["left", "right"].flatMap((side) => [
    { of: `${side}Thigh`, axis: "x", value: -90 }, { of: `${side}Shank`, axis: "x", value: 100 }, { of: `${side}Foot`, axis: "x", value: -10 },
    { of: `${side}Thigh`, axis: "z", value: 0.001 }, { of: `${side}Foot`, axis: "z", value: -0.001 },
  ]);
  const lean: number = Math.PI / 18;
  const place = { position: { x: 0, y: 0.125 + SHANK * AutoMovieGeometryMath.cos(lean), z: SHANK * AutoMovieGeometryMath.sin(lean) - THIGH }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const problem = state({ ...stated, body: { ...stated.body, place, values } }, true, ROUNDS);
  const { state: found, rounds, stopped }: ISolvedSteps = searchPose(problem);
  const { x } = found.pose.bodies[0]!.root.position;
  assert.ok(Math.abs(x) <= 1e-4, `root at ${x} m, ${stopped} after ${rounds} rounds`);
});

describe("A wish of a later rank never keeps an earlier one from being met", (): void => {
  for (const one of [squat(true), squat(false), rail(), fourLegged(false), fourLegged(true)])
    test(one.name, (): void => {
      const solve = (whole: boolean) => {
        const problem = state(one, whole, ROUNDS);
        const solved: ISolvedSteps = searchPose(problem);
        const most = (last: number): number => Math.max(...solved.state.misses.filter(
          (_, rank) => problem.ranks[rank]!.phase === 0 || (problem.ranks[rank]!.phase === 1 && problem.ranks[rank]!.rank <= last),
        ).map((miss) => miss.most));
        const told: string = `${solved.stopped} after ${solved.rounds} rounds, misses ${missed(solved.state)}`;
        return { earlier: most(WEAK - 1), all: most(WEAK), told };
      };
      const alone = solve(false);
      assert.ok(alone.earlier <= 1, `the earlier ranks alone: ${alone.told}`);
      const both = solve(true);
      assert.ok(both.earlier <= 1, both.told);
      assert.equal(both.all <= 1, one.agrees, both.told);
    });
});


test("an exhausted search keeps the better posture in rank order, including the one it began at", (): void => {
  const carriage = rail();
  const at = (value: number): ICase => ({
    ...carriage,
    body: { ...carriage.body, values: ["joint-1", "joint-2"].map((of) => ({ of, axis: "along", value })) },
  });
  // The upper arm stands at 30 degrees and the lower at 60 in the world.
  // A straight step toward the bend follows the tangent and loses the held height.
  const arm: ICase = {
    name: "a bent arm holding its height", agrees: true,
    body: { rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: true,
      values: ["joint-1", "joint-2"].map((of) => ({ of, axis: "turn", value: 30 })) },
    strong: [wishFrame({ id: "height", rank: STRONG, of: onBody("arm", "tip"), hold: { y: (Math.sqrt(3) + 1) / 4 } })],
    weak: [wishValue("arm", { of: "joint-2", axis: "turn", value: 50 }, 0.1)],
  };
  let improved: number = 0;
  const losses: string[] = [];
  for (const one of [arm, at(0), at(0.875), squat(true), fourLegged(false), fourLegged(true)]) {
    const start = searchPose(state(one, true, 0)).state;
    for (const limit of [1, 2, 3, 4]) {
      const answer = searchPose(state(one, true, limit));
      if (answer.stopped !== "rounds") continue;
      assert.equal(answer.rounds, limit);
      if (comparePoses(answer.state, start, 0)) ++improved;
      if (comparePoses(start, answer.state, 0))
        losses.push(`${one.name} after ${limit} rounds from ${missed(start)} to ${missed(answer.state)}`);
    }
  }
  assert.ok(improved > 0);
  assert.deepEqual(losses, []);
});
