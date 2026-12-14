import type { IAutoMovieMotionTarget } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

/** A world-space aiming mark downrange of a thrower's lane. */
function mark(x: number, y: number, z: number): IAutoMovieMotionTarget {
  return { kind: "point", frame: "world", at: { x, y, z } };
}

/**
 * Each thrower stands in a 2.4 m lane facing +Z with their props staged on
 * the right-hand side at waist height so every pick-up and overarm throw
 * clears the body and neighboring lanes.
 */
const LANES: readonly [number, number, number, number] = [-3.6, -1.2, 1.2, 3.6];
const RACK_Y: number = 0.92;
const RACK_Z: number = 0.32;

const PROPS: IPlaygroundComposition.IObject[] = [
  object("javelin", "createJavelin", "men", LANES[0] - 0.24, RACK_Z, 0, 0),
  object("spear", "createPolearm", "spear", LANES[0] - 0.16, RACK_Z + 0.08, 0, RACK_Y - 0.7),
  object("knife", "createSword", "knife", LANES[1] - 0.24, RACK_Z, 0, RACK_Y),
  object("grenade", "createStageGrenadeProp", undefined, LANES[1] - 0.16, RACK_Z + 0.08, 0, RACK_Y),
  object("stone", "createStageStoneProp", undefined, LANES[2] - 0.22, RACK_Z, 0, RACK_Y),
  object("sling", "createStageSling", undefined, LANES[3] - 0.22, RACK_Z, 0, RACK_Y),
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
      act("pickUp", { prop: "javelin", handle: "grip", hand: "right", lift: 0 }),
      act("throwObject", {
        prop: "javelin",
        style: "overarm",
        angle: 32,
        attitude: { kind: "velocity" },
        target: mark(LANES[0], 1.4, 8),
      }),
      act("pickUp", { prop: "spear", handle: "shaft", hand: "right", lift: 0 }),
      act("throwObject", {
        prop: "spear",
        style: "overarm",
        angle: 28,
        attitude: { kind: "velocity" },
        target: mark(LANES[0], 1.4, 7),
      }),
    ]),
    person("t2", "f1", LANES[1], 0, 0, [
      act("pickUp", { prop: "knife", handle: "grip", hand: "right", lift: 0 }),
      act("throwObject", {
        prop: "knife",
        style: "overarm",
        attitude: { kind: "turns" },
        target: mark(LANES[1], 1.4, 4.5),
      }),
      act("pickUp", { prop: "grenade", handle: "body", hand: "right", lift: 0 }),
      act("throwObject", {
        prop: "grenade",
        style: "overarm",
        target: mark(LANES[1], 1.0, 6),
      }),
    ]),
    person("t3", "m2", LANES[2], 0, 0, [
      act("pickUp", { prop: "stone", handle: "body", hand: "right", lift: 0 }),
      act("throwObject", {
        prop: "stone",
        style: "overarm",
        target: mark(LANES[2], 1.2, 6),
      }),
    ]),
    person("t4", "f2", LANES[3], 0, 0, [
      act("pickUp", { prop: "sling", handle: "grip", hand: "right", lift: 0 }),
      act("throwObject", {
        prop: "slingStone",
        style: "overarm",
        implement: { prop: "sling", point: "pouch" },
        target: mark(LANES[3], 1.4, 8),
      }),
    ]),
  ],
  PROPS,
);
