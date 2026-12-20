import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

const recoil: number = 1.6;

/** Field gun at battery on the origin facing +Z, fixed during the crew drill. */
const GUN: IPlaygroundComposition.IObject = {
  ...object("gun", "createCannon", "fieldGun", 0, 0, 0, 0, { recoil }),
  fixed: true,
};
const GUN_MODEL: SceneArchetype.Model = SceneArchetype.model(GUN);
const MUZZLE: IAutoMovieVector3 = GUN_MODEL.affordance("muzzle").frame.translation;
const VENT: IAutoMovieVector3 = GUN_MODEL.affordance("vent").frame.translation;
const SCREW: IAutoMovieVector3 = GUN_MODEL.affordance("screw").frame.translation;
const LANYARD: IAutoMovieVector3 = GUN_MODEL.affordance("lanyard").frame.translation;

const RAMMER_BASE: IPlaygroundComposition.IObject = object("rammer", "createStageSpongeRammer", undefined, 0, 0, 0);
const RAMMER_SHAFT_Y: number = SceneArchetype.model(RAMMER_BASE).affordance("shaft").frame.translation.y;

/** Published battery marks shared by the crew scene and its individual drills. */
export const CANNON_DRILL = {
  gun: GUN, recoil, muzzle: MUZZLE, vent: VENT, screw: SCREW, lanyard: LANYARD,
  rammerShaftY: RAMMER_SHAFT_Y,
} as const;

/**
 * Cannon crew drill: gunners sponge, load, ram, prime, point and fire a
 * 6-pdr M1841 field gun in cued sequence beside its limber and spare round shot.
 */
export const SCENE_CANNON_CREW: IScene = scene(
  {
    id: "cannon-crew",
    title: "Cannon crew",
    summary:
      "A crew sponges, loads, rams, primes, points and fires a field gun; the carriage recoils and the ball bounces through a column.",
    setting: "troops",
    roles: {
      n1: "sponger",
      n2: "loader",
      n5: "rammer",
      n3: "vent server",
      gunner: "gunner",
      n4: "lanyard firer",
    },
    needs: [],
    view: "three-quarter",
  },
  "cannon-crew",
  [
    // No. 1: sponges the bore.
    person("n1", "m1", 0.45, MUZZLE.z + RAMMER_SHAFT_Y + 0.12, -90, [
      act("pickUp", { prop: "sponge-staff", handle: "shaft", hand: "right", lift: 0, reach: 0.35 }),
      act(
        "sponge",
        { gun: "gun", rammer: "sponge-staff", hand: "right", depth: 0.25, reach: 0.35, stroke: 0.7, relax: 0.35 },
        { anchor: "cannon-sponge" },
      ),
    ]),
    // No. 2: loads the cartridge into the muzzle once sponging clears.
    person("n2", "m2", -0.45, MUZZLE.z - 0.16, 90, [
      act("pickUp", { prop: "charge", handle: "grip", hand: "right", lift: 0, reach: 0.35 }),
      act(
        "load",
        {
          gun: "gun",
          charge: "charge",
          hand: "right",
          carry: 0.4,
          releaseSeconds: 0.18,
          release: 0.35,
          setback: 0.04,
          retreat: 0.04,
        },
        { anchor: "cannon-load", sync: { of: "cannon-sponge", event: "relax" } },
      ),
    ]),
    // Rammer assistant: rams the seated charge home once loading finishes.
    person("n5", "m1", -0.45, MUZZLE.z + RAMMER_SHAFT_Y + 0.12, 90, [
      act("pickUp", { prop: "rammer-staff", handle: "shaft", hand: "left", lift: 0, reach: 0.35 }),
      act(
        "ram",
        { gun: "gun", rammer: "rammer-staff", hand: "left", depth: 0.25, reach: 0.35, stroke: 0.7, relax: 0.35 },
        { anchor: "cannon-ram", sync: { of: "cannon-load", event: "end" } },
      ),
    ]),
    // No. 3: pricks the cartridge through the breech vent once ramming finishes.
    person("n3", "m1", 0.45, VENT.z + 0.16, -90, [
      act("pickUp", { prop: "wire", handle: "grip", hand: "right", lift: 0, reach: 0.35 }),
      act(
        "prime",
        { kind: "prick", gun: "gun", wire: "wire", hand: "right", reach: 0.3, stroke: 0.4, relax: 0.3 },
        { anchor: "cannon-prime", sync: { of: "cannon-ram", event: "relax" } },
      ),
    ]),
    // Gunner: lays elevation on the elevating screw after priming.
    person("gunner", "f1", SCREW.x + 0.35, SCREW.z - 0.35, -45, [
      act(
        "point",
        { kind: "elevate", gun: "gun", hand: "right", turn: 90, reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 },
        { anchor: "cannon-point", sync: { of: "cannon-prime", event: "relax" } },
      ),
    ]),
    // No. 4: pulls the friction-primer lanyard once the piece is laid.
    person("n4", "m2", LANYARD.x + 0.35, LANYARD.z - 0.35, -45, [
      act(
        "pullLanyard",
        { gun: "gun", hand: "right", reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 },
        { anchor: "cannon-fire", sync: { of: "cannon-point", event: "relax" } },
      ),
    ]),
  ],
  [
    GUN,
    object("sponge-staff", "createStageSpongeRammer", undefined, 0.26, MUZZLE.z + RAMMER_SHAFT_Y + 0.30, 0, 1.04 - RAMMER_SHAFT_Y),
    {
      ...object("rammer-staff", "createStageSpongeRammer", undefined, -0.26, MUZZLE.z + RAMMER_SHAFT_Y + 0.30, 0, 1.04 + RAMMER_SHAFT_Y),
      rotation: { x: 1, y: 0, z: 0, w: 0 },
    },
    object("charge", "createStageCartridgeProp", undefined, -0.10, MUZZLE.z - 0.38, 0, 0.96, { diameter: 0.0165 }),
    object("wire", "createStagePrimingWire", undefined, 0.18, VENT.z + 0.34, 0, 0.95, { mass: 0.026 }),
    object("shot", "createStageRoundProp", undefined, -1.3, MUZZLE.z - 0.8, 0, 0, { model: "sixPounder" }),
    { ...object("limber", "createLimber", undefined, 0, -5.2, 0), fixed: true },
  ],
);
