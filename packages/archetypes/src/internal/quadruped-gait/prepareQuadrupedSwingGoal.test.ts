import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { HORSE_STANCE } from "../quadruped-anatomy/HORSE_STANCE";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";
import { planArchetypeTrajectoryLegs } from "../trajectory/planArchetypeTrajectoryLegs";
import type { IQuadrupedStridePlanPlan } from "./IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "./IQuadrupedStridePlanPreparedStride";
import type { IQuadrupedSwingGoalTrack } from "./IQuadrupedSwingGoalTrack";
import { prepareQuadrupedSwingGoal } from "./prepareQuadrupedSwingGoal";
import type { QuadrupedSwingGoalRead } from "./QuadrupedSwingGoalRead";
import { stancesQuadrupedHoofTrack } from "./stancesQuadrupedHoofTrack";

const WALK: AutoMovieArchetypeQuadrupedGait.IGait = {
  rows: [
    { speed: 1, stride: 1, deviation: 0, stance: 0.5 },
    { speed: 4, stride: 3, deviation: 0, stance: 0.5 },
  ],
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  bob: 0,
  nod: { range: 0, timing: "support" },
  fold: { fore: 0.3, hind: 0.4 },
  lift: { fore: 0.2, hind: 0.1 },
};

const SPECIES: AutoMovieArchetypeQuadruped.ISpecies = {
  archetype: "horse",
  stance: HORSE_STANCE,
  foot: "hoof",
  nodding: [],
  table: { limbs: [], order: ["walk"], gaits: { walk: WALK }, reference: 1, hysteresis: 0, follow: { fore: 0, hind: 0 } },
};

// 12 m straight at an even 3 m/s, four seconds long; one stride a second.
const PLAN: AutoMovieArchetypeTrajectory.IPlan = planArchetypeTrajectoryLegs("horse", {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 12 }],
  cruise: 3,
  startSpeed: 3,
  endSpeed: 3,
});

const STRIDE: IQuadrupedStridePlanPreparedStride = {
  gait: "walk",
  lead: "left",
  timing: (): AutoMovieArchetypeQuadrupedGait.ITiming => ({ stride: 1, deviation: 0, duty: 0.5 }),
};

/** Every hoof lands at each whole phase, one phase a second. */
const STRIDES: IQuadrupedStridePlanPlan = {
  total: 4,
  strideOf: (): IQuadrupedStridePlanPreparedStride => STRIDE,
  phaseAt: (t: number): number => t,
  secondsAt: (phase: number): number => phase,
  landing: (_limb: AutoMovieArchetypeQuadrupedBody.Limb, index: number): number => index,
  latest: (_limb: AutoMovieArchetypeQuadrupedBody.Limb, phase: number): number => Math.floor(phase),
};

const TRACK: IQuadrupedSwingGoalTrack = {
  species: SPECIES,
  withers: 1,
  strides: STRIDES,
  stance: stancesQuadrupedHoofTrack(PLAN, (phase: number): number => phase),
  departure: undefined,
  worldAnchors: false,
  ground: undefined,
  trial: false,
  flight: undefined,
  takeoff: 0,
  landing: 0,
  shown: PLAN.at,
  liveLean: false,
  tuckWeight: (): number => 0,
};

/** A straight limb whose hoof rests half a metre ahead of the body origin. */
const REST: readonly IAutoMovieVector3[] = [1.2, 0.9, 0.5, 0.2, 0].map((y: number): IAutoMovieVector3 => ({ x: 0.3, y, z: 0.5 }));

const READ: QuadrupedSwingGoalRead = prepareQuadrupedSwingGoal(TRACK, {
  limb: "leftFore",
  rest: REST,
  clear: (point: IAutoMovieVector3): IAutoMovieVector3 => point,
  crossings: undefined,
  goal: (_t: number, goal: IQuadrupedRidePoseGoal): IQuadrupedRidePoseGoal => goal,
  tuck: (goal: IQuadrupedRidePoseGoal): IQuadrupedRidePoseGoal => goal,
});

function read(phase: number): IQuadrupedRidePoseGoal {
  return READ(PLAN.at(phase), phase, phase);
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual}`);
}

describe("prepareQuadrupedSwingGoal", (): void => {
  test("holds a planted hoof still in the world, loaded and unlifted", (): void => {
    // Planted half its 1.5 m travel ahead of its 0.5 m neutral point at touchdown.
    for (const phase of [1, 1.2, 1.4]) {
      const goal: IQuadrupedRidePoseGoal = read(phase);
      near(goal.z + PLAN.at(phase).progress, 3 + 1.25, `world z at ${phase}`);
      assert.deepEqual([goal.lift, goal.fold, goal.load], [0, 0, 1]);
    }
  });

  test("lifts off where the stance left the hoof", (): void => {
    const goal: IQuadrupedRidePoseGoal = read(1.5);
    near(goal.z, -0.25, "z");
    near(goal.lift, 0, "lift");
  });

  test("raises the hoof by the gait's lift and fold at mid-swing, over the neutral point", (): void => {
    const goal: IQuadrupedRidePoseGoal = read(1.75);
    near(goal.z, 0.5, "z");
    near(goal.lift, 0.2, "lift");
    near(goal.fold, 0.3, "fold");
    // At even speed the load is 1 - s (2 - s) with s = sin(pi along): none at mid-swing.
    near(goal.load ?? Number.NaN, 0, "load");
  });

  test("unloads the swinging hoof by the chord weight of its progress", (): void => {
    // A quarter of the way through the swing the hoof carries part of its weight: (1 - s)^2 with 0 < s < 1.
    const goal: IQuadrupedRidePoseGoal = read(1.5 + 0.125);
    const load: number = goal.load ?? Number.NaN;
    assert.ok(load > 0 && load < 1, String(load));
  });

  test("lands where the next stance plants the hoof", (): void => {
    const goal: IQuadrupedRidePoseGoal = read(2);
    near(goal.z, 1.25, "z");
    assert.equal(goal.lift, 0);
  });
});
