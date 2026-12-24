import type { IAutoMovieBodyMeasure, IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";
import type { AutoMovieMotionHumanTextile } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { STANDARD_GRAVITY } from "./sceneFrame";

const { act, object, person, staged } = SceneBuild;

const LENGTH: number = 3;
const ROWS: number = 31;
const DIAMETER: number = 0.02;
// Support the full radius of the two endpoint particles.
const BENCH_LENGTH: number = (LENGTH + DIAMETER) / 2;
/** The height of the benches, metres. */
const BENCH: number = 1.067;
const BENCH_DEPTH: number = 0.813;
const DEPTH: number = 0.06;
const DRAW_X: number = -0.08;
const LIFT: number = 0.1;
const READY: number = 0.4;
const ROPE: string = "tug-rope";

/** The stock rope lies across two staging benches. */
const CORD: IPlaygroundComposition.IObject = {
  ...object(ROPE, "createCord", "rope", 0, DEPTH, 0, BENCH, { length: LENGTH, diameter: DIAMETER, linearMass: 0.25 }),
  soft: {
    columns: 1,
    rows: ROWS,
    friction: 0.42,
    solver: {
      fixedStepDuration: 1 / 180,
      referenceSpeed: 0.75,
      maxSteps: 900,
      gravity: { x: 0, y: -STANDARD_GRAVITY, z: 0 },
      drag: 0.7,
      iterations: 8,
      stiffness: { structural: 1, shear: 0, bend: 0.2 },
      compliance: { structural: 0.0000003, shear: 0, bend: 0.0004 },
    },
    colliders: [
      { kind: "box", id: "benches",
        min: { x: -BENCH_LENGTH, y: BENCH - 0.04, z: DEPTH - BENCH_DEPTH / 2 },
        max: { x: BENCH_LENGTH, y: BENCH, z: DEPTH + BENCH_DEPTH / 2 } },
      { kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 },
    ],
  },
};

/** A hand's authored start and end on the line in model particle order. */
function onRope(particle: number, dx: number, dy: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x: LENGTH * (0.5 - particle / (ROWS - 1)) + dx, y: BENCH + dy, z: DEPTH },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/** Each actor takes two distinct particles of the same rope. */
function pull(left: number, right: number): AutoMovieMotionHumanTextile.IPull {
  return {
    prop: ROPE,
    approach: 0.5,
    hold: 0.45,
    withdraw: 0.45,
    grasp: {
      left: { particle: left, at: onRope(left, 0, 0) },
      right: { particle: right, at: onRope(right, 0, 0) },
    },
    pull: { seconds: 0.72, to: { left: onRope(left, DRAW_X, LIFT), right: onRope(right, DRAW_X, LIFT) } },
  };
}

/**
 * From the middle of a person back to front to the nearer hand on the rope,
 * metres: half the trunk, half the hand that holds the rope across it, and as
 * much again free between the two.
 */
function ahead({ chestDepth, handBreadth }: IAutoMovieBodyMeasure): number {
  return chestDepth / 2 + handBreadth;
}

/**
 * One rehearsal draw on opposing ends of an inanimate stage rope. Both marks
 * receive the same ready cue and each actor owns their own motion throughout.
 * The grip preceding the draw follows the TWIF Rules Manual (2025), rule 27.3.
 * https://tugofwar-twif.org/wp-content/uploads/2025/08/TWIF-Rules-Manual-2025-final-edition-II-1.pdf#page=34
 */
export const SCENE_TUG_OF_WAR: IScene = staged(
  {
    id: "tug-of-war",
    title: "Tug-of-war rehearsal",
    summary: "Two actors take opposite ends of a rope on cue and rehearse one controlled draw and release.",
    setting: "sport",
    view: "front",
    roles: { ari: "draws the rope", bez: "matches the draw" },
    needs: [],
  },
  "tug-of-war",
  { ari: "m1", bez: "m2" },
  ({ ari, bez }) => ({
    performers: [
      // Each stands in line with the rope, behind its end. The hand at the end
      // comes nearest to ari when the draw is over and to bez before it begins.
      person("ari", ari.body, -(LENGTH / 2 - DRAW_X) - ahead(ari.measure), DEPTH, 90, [
        act("stand", { hold: READY, sway: 0 }),
        act("pullRope", pull(ROWS - 1, ROWS - 3), { sync: { of: "rehearsal", event: "ready" } }),
      ]),
      person("bez", bez.body, LENGTH / 2 + ahead(bez.measure), DEPTH, -90, [
        act("stand", { hold: READY, sway: 0 }),
        act("pullRope", pull(0, 2), { sync: { of: "rehearsal", event: "ready" } }),
      ]),
    ],
    objects: [
      CORD,
      object("tug-bench-west", "createTable", "bar", -BENCH_LENGTH / 2, DEPTH, 0, 0, { height: BENCH, length: BENCH_LENGTH, depth: BENCH_DEPTH, mass: 79 }),
      object("tug-bench-east", "createTable", "bar", BENCH_LENGTH / 2, DEPTH, 0, 0, { height: BENCH, length: BENCH_LENGTH, depth: BENCH_DEPTH, mass: 79 }),
    ],
    cues: { rehearsal: [{ name: "ready", seconds: READY }] },
  }),
);
