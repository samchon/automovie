import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { preparePlacedObject } from "./preparePlacedObject";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

const { act, belted, carrier, counter, drawn, object, person, seated, staged, toes, world }: typeof SceneBuild = SceneBuild;

/** Each thrower stands in a 2.4 m lane facing +Z, which clears an overarm throw of the neighbouring lanes. */
const LANES: readonly [number, number, number, number] = [-3.6, -1.2, 1.2, 3.6];

/**
 * A rack on the floor before the thrower's right shoulder, and the two shafts
 * that stand in it: each on the floor of its slot and against the rail above.
 */
function rackOfShafts(x: number, measure: IAutoMovieBodyMeasure, compiler: AutoMovieCompiler): IPlaygroundComposition.IObject[] {
  const rack: IPlaygroundComposition.IObject = {
    // Its front faces the thrower.
    ...object("rack", "createWeaponRack", undefined, x - measure.shoulderHalfWidth, 0, 180, 0, {
      model: "medievalExtreme", post: 0.04, mass: 14,
    }),
    fixed: true,
  };
  const depth: number = SceneArchetype.model(rack, undefined, compiler).dimensions.depth!;
  // Its base stands just off the toes.
  const placed: IPlaygroundComposition.IObject = { ...rack, z: toes(measure) + 0.03 + depth / 2 };
  const site = preparePlacedObject(placed, compiler).at();
  function standing(slot: number, shaft: IPlaygroundComposition.IObject): IPlaygroundComposition.IObject {
    const radius: number = SceneArchetype.model(shaft, undefined, compiler).dimensions.diameter! / 2;
    const rail = site(`rail${slot}`);
    const against = sceneFrame.addScaled(rail.position, sceneFrame.rotateVector(rail.rotation, { x: 0, y: 1, z: 0 }), radius);
    return { ...shaft, x: against.x, y: site(`slot${slot}`).position.y, z: against.z };
  }
  return [
    placed,
    // The slots run from the thrower's left to the right. The spear stands
    // farther out, clear of the arm that throws the javelin.
    standing(3, object("javelin", "createJavelin", "men", 0, 0, 0, 0, { cordThickness: 0.003 })),
    standing(6, object("spear", "createPolearm", "spear", 0, 0, 0, 0, { length: 2.5, diameter: 0.02 })),
  ];
}

/** Four throwers launch all six historic throwing weapons on their own flights. */
export const SCENE_THROWING_WEAPONS: IScene = staged(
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
  { t1: "m1", t2: "f1", t3: "m2", t4: "f2" },
  ({ t1, t2, t3, t4 }, compiler) => ({ performers: [
    person("t1", t1.body, LANES[0], 0, 0, [
      act("pickUp", { prop: "javelin", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "javelin",
        side: "right",
        attitude: { kind: "velocity" },
        aim: { type: "angle", target: world(LANES[0], 1.4, 8), elevation: 32 },
      }),
      act("pickUp", { prop: "spear", handle: "shaft", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "spear",
        side: "right",
        attitude: { kind: "velocity" },
        aim: { type: "angle", target: world(LANES[0], 1.4, 7), elevation: 28 },
      }),
    ]),
    person("t2", t2.body, LANES[1], 0, 0, [
      ...drawn("knife", "sheath"),
      act("throwObject", {
        prop: "knife",
        side: "right",
        attitude: { kind: "turns" },
        aim: { type: "angle", target: world(LANES[1], 1.4, 4.5), elevation: 18 },
      }),
      act("pickUp", { prop: "grenade", handle: "body", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "grenade",
        side: "right",
        aim: { type: "angle", target: world(LANES[1], 1.0, 6), elevation: 35 },
      }),
    ]),
    person("t3", t3.body, LANES[2], 0, 0, [
      act("pickUp", { prop: "stone", handle: "body", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "stone",
        side: "right",
        aim: { type: "angle", target: world(LANES[2], 1.2, 6), elevation: 28 },
      }),
    ]),
    person("t4", t4.body, LANES[3], 0, 0, [
      act("pickUp", { prop: "sling", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
      act("throwObject", {
        prop: "slingStone",
        side: "right",
        from: { prop: "sling", point: "pouch" },
        aim: { type: "angle", target: world(LANES[3], 1.4, 8), elevation: 24 },
      }),
    ]),
  ],
  objects: [
    ...rackOfShafts(LANES[0], t1.measure, compiler),
    carrier("sheath", "sheath", "t2", "right", 0, 0.085, {
      blade: "knife", length: 0.34, width: 0.045, thickness: 0.016, wall: 0.004, throat: 0.04, throatLip: 0.006, mass: 0.1,
    }, compiler),
    {
      ...seated("knife", "knife", "sheath"),
      params: { bladeLength: 0.178, bladeWidth: 0.031, hiltLength: 0.1236, balance: 0.01, mass: 0.32 },
    },
    ...counter("grenade-counter", { x: LANES[1], z: 0, yaw: 0, measure: t2.measure }, [
      { subject: "grenade", producer: "createStageGrenadeProp", params: { fuzeRadius: 0.015 } },
    ], compiler),
    ...counter("stone-counter", { x: LANES[2], z: 0, yaw: 0, measure: t3.measure }, [
      { subject: "stone", producer: "createStageStoneProp" },
    ], compiler),
    // The sling hangs from the belt by its finger loop, its stone in the pouch.
    belted({
      subject: "sling", producer: "createStageSling", params: { loop: 0.025, knot: 0.015, mass: 0.075 }, by: "grip",
    }, "t4", t4.measure, "right", compiler),
    {
      ...object("slingStone", "createStageStoneProp", undefined, LANES[3], 0),
      mounted: { prop: "sling", point: "pouch", offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    },
  ] }),
);
