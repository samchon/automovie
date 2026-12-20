import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

/** A world-space aiming mark downrange of a thrower's lane. */
function mark(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** Authored overarm release frame above the right shoulder. */
const OVERARM_RELEASE: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "shoulderRight" },
  axes: "heading",
  x: { metres: -0.08 },
  y: { shares: { forearm: 0.9 } },
  z: { shares: { forearm: 0.7 } },
};

const OVERARM_SWING = {
  start: "start",
  point: OVERARM_RELEASE,
  follow: { metres: 0.35 },
  end: "end",
} as const;

const OVERARM_APPROACH = [
  { name: "deliver", length: 0.45, fixed: true, event: false },
] as const;

/**
 * Each thrower stands in a 2.4 m lane facing +Z with their props staged on
 * the right-hand side at waist height so every pick-up and overarm throw
 * clears the body and neighboring lanes.
 */
const LANES: readonly [number, number, number, number] = [-3.6, -1.2, 1.2, 3.6];
const RACK_Y: number = 0.92;
const RACK_Z: number = 0.32;

const PROPS: IPlaygroundComposition.IObject[] = [
  object("javelin", "createJavelin", "men", LANES[0] - 0.24, RACK_Z, 0, 0, { cordThickness: 0.003 }),
  object("spear", "createPolearm", "spear", LANES[0] - 0.16, RACK_Z + 0.08, 0, RACK_Y - 0.7, {
    length: 2.5, diameter: 0.02,
  }),
  object("knife", "createSword", "knife", LANES[1] - 0.24, RACK_Z, 0, RACK_Y, {
    bladeLength: 0.178, bladeWidth: 0.031, hiltLength: 0.1236, balance: 0.01, mass: 0.32,
  }),
  object("grenade", "createStageGrenadeProp", undefined, LANES[1] - 0.16, RACK_Z + 0.08, 0, RACK_Y, {
    fuzeRadius: 0.015,
  }),
  object("stone", "createStageStoneProp", undefined, LANES[2] - 0.22, RACK_Z, 0, RACK_Y),
  object("sling", "createStageSling", undefined, LANES[3] - 0.22, RACK_Z, 0, RACK_Y, {
    loop: 0.025, knot: 0.015, mass: 0.075,
  }),
  object("slingStone", "createStageStoneProp", undefined, LANES[3] - 0.22, RACK_Z, 0, RACK_Y),
];

/** Four throwers launch all six historic throwing weapons on their own flights. */
export const SCENE_THROWING_WEAPONS: IScene = scene(
  {
    id: "throwing-weapons",
    title: "Throwing weapons",
    summary:
      "A javelin, a spear, a knife, a grenade, a stone and a sling, each thrown and flying to its mark.",
    setting: "combat",
    roles: {
      t1: "thrower",
      t2: "thrower",
      t3: "thrower",
      t4: "slinger",
    },
    needs: [],
  },
  "throwing-weapons",
  [
    person("t1", "m1", LANES[0], 0, 0, [
      act("pickUp", { prop: "javelin", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "javelin",
        side: "right",
        attitude: { kind: "velocity" },
        aim: { type: "angle", target: mark(LANES[0], 1.4, 8), elevation: 32 },
        swing: OVERARM_SWING,
        approach: OVERARM_APPROACH,
        recover: 0.4,
      }),
      act("pickUp", { prop: "spear", handle: "shaft", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "spear",
        side: "right",
        attitude: { kind: "velocity" },
        aim: { type: "angle", target: mark(LANES[0], 1.4, 7), elevation: 28 },
        swing: OVERARM_SWING,
        approach: OVERARM_APPROACH,
        recover: 0.4,
      }),
    ]),
    person("t2", "f1", LANES[1], 0, 0, [
      act("pickUp", { prop: "knife", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "knife",
        side: "right",
        attitude: { kind: "turns" },
        aim: { type: "angle", target: mark(LANES[1], 1.4, 4.5), elevation: 18 },
        swing: OVERARM_SWING,
        approach: OVERARM_APPROACH,
        recover: 0.4,
      }),
      act("pickUp", { prop: "grenade", handle: "body", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "grenade",
        side: "right",
        aim: { type: "angle", target: mark(LANES[1], 1.0, 6), elevation: 35 },
        swing: OVERARM_SWING,
        approach: OVERARM_APPROACH,
        recover: 0.4,
      }),
    ]),
    person("t3", "m2", LANES[2], 0, 0, [
      act("pickUp", { prop: "stone", handle: "body", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "stone",
        side: "right",
        aim: { type: "angle", target: mark(LANES[2], 1.2, 6), elevation: 28 },
        swing: OVERARM_SWING,
        approach: OVERARM_APPROACH,
        recover: 0.4,
      }),
    ]),
    person("t4", "f2", LANES[3], 0, 0, [
      act("pickUp", { prop: "sling", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "slingStone",
        side: "right",
        from: { prop: "sling", point: "pouch" },
        aim: { type: "angle", target: mark(LANES[3], 1.4, 8), elevation: 24 },
        swing: OVERARM_SWING,
        approach: OVERARM_APPROACH,
        recover: 0.4,
      }),
    ]),
  ],
  PROPS,
);
