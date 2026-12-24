import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, belted, object, person, rested, staged }: typeof SceneBuild = SceneBuild;

/** Field gun at battery on the origin facing +Z, fixed during the crew drill. */
const GUN: IPlaygroundComposition.IObject = {
  ...object("gun", "createCannon", "fieldGun", 0, 0, 0, 0, { recoil: 1.6 }),
  fixed: true,
};

const RAMMER_BASE: IPlaygroundComposition.IObject = object("rammer", "createStageSpongeRammer", undefined, 0, 0, 0);

interface ICannonMarks {
  readonly muzzle: IAutoMovieVector3;
  readonly vent: IAutoMovieVector3;
  readonly screw: IAutoMovieVector3;
  readonly lanyard: IAutoMovieVector3;
  readonly rammerShaftY: number;
}

function measureCannonMarks(compiler: AutoMovieCompiler): ICannonMarks {
  const gunModel: SceneArchetype.Model = SceneArchetype.model(GUN, undefined, compiler);
  return {
    muzzle: gunModel.affordance("muzzle").frame.translation,
    vent: gunModel.affordance("vent").frame.translation,
    screw: gunModel.affordance("screw").frame.translation,
    lanyard: gunModel.affordance("lanyard").frame.translation,
    rammerShaftY: SceneArchetype.model(RAMMER_BASE, undefined, compiler).affordance("shaft").frame.translation.y,
  };
}

const CANNON_CREW_ABOUT: SceneBuild.IAbout = {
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
};

/**
 * Cannon crew drill: gunners sponge, load, ram, prime, point and fire a
 * 6-pdr M1841 field gun in cued sequence beside its limber and spare round shot.
 */
export const SCENE_CANNON_CREW: IScene = staged(
  CANNON_CREW_ABOUT,
  "cannon-crew",
  { n1: "m1", n2: "m2", n5: "m1", n3: "m1", gunner: "f1", n4: "m2" },
  ({ n1, n2, n5, n3, gunner, n4 }, compiler) => {
    const { muzzle, vent, screw, lanyard, rammerShaftY } = measureCannonMarks(compiler);
    return {
      performers: [
        // No. 1: sponges the bore.
        person("n1", n1.body, 0.45, muzzle.z + rammerShaftY + 0.12, -90, [
          act("pickUp", { prop: "sponge-staff", handle: "shaft", hand: "right", lift: 0, reach: 0.35 }),
          act(
            "sponge",
            { gun: "gun", rammer: "sponge-staff", hand: "right", depth: 0.25, reach: 0.35, stroke: 0.7, relax: 0.35 },
            { anchor: "cannon-sponge" },
          ),
        ]),
        // No. 2: loads the cartridge into the muzzle once sponging clears.
        person("n2", n2.body, -0.45, muzzle.z - 0.16, 90, [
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
        person("n5", n5.body, -0.45, muzzle.z + rammerShaftY + 0.12, 90, [
          act("pickUp", { prop: "rammer-staff", handle: "shaft", hand: "left", lift: 0, reach: 0.35 }),
          act(
            "ram",
            { gun: "gun", rammer: "rammer-staff", hand: "left", depth: 0.25, reach: 0.35, stroke: 0.7, relax: 0.35 },
            { anchor: "cannon-ram", sync: { of: "cannon-load", event: "end" } },
          ),
        ]),
        // No. 3: pricks the cartridge through the breech vent once ramming finishes.
        person("n3", n3.body, 0.45, vent.z + 0.16, -90, [
          act("pickUp", { prop: "wire", handle: "grip", hand: "right", lift: 0, reach: 0.35 }),
          act(
            "prime",
            { kind: "prick", gun: "gun", wire: "wire", hand: "right", reach: 0.3, stroke: 0.4, relax: 0.3 },
            { anchor: "cannon-prime", sync: { of: "cannon-ram", event: "relax" } },
          ),
        ]),
        // Gunner: lays elevation on the elevating screw after priming.
        person("gunner", gunner.body, screw.x + 0.35, screw.z - 0.35, -45, [
          act(
            "point",
            { kind: "elevate", gun: "gun", hand: "right", turn: 90, reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 },
            { anchor: "cannon-point", sync: { of: "cannon-prime", event: "relax" } },
          ),
        ]),
        // No. 4: pulls the friction-primer lanyard once the piece is laid.
        person("n4", n4.body, lanyard.x + 0.35, lanyard.z - 0.35, -45, [
          act(
            "pullLanyard",
            { gun: "gun", hand: "right", reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 },
            { anchor: "cannon-fire", sync: { of: "cannon-point", event: "relax" } },
          ),
        ]),
      ],
      objects: [
        GUN,
        /** @todo The two staffs stand on end on the ground and nobody holds them. Waits for a composition that starts with a thing in a hand; then their men hold them from the start. */
        rested(object("sponge-staff", "createStageSpongeRammer", undefined, 0.26, muzzle.z + rammerShaftY + 0.30), compiler),
        rested({
          ...object("rammer-staff", "createStageSpongeRammer", undefined, -0.26, muzzle.z + rammerShaftY + 0.30),
          rotation: { x: 1, y: 0, z: 0, w: 0 },
        }, compiler),
        // The loader has the cartridge at the belt, and the vent server the
        // wire, which hangs by its ring with the point down.
        belted({ subject: "charge", producer: "createStageCartridgeProp", params: { diameter: 0.0165 }, by: "grip" }, "n2", n2.measure, "right", compiler),
        belted({
          subject: "wire", producer: "createStagePrimingWire", params: { mass: 0.026 }, by: "grip", turn: { x: 1, y: 0, z: 0, w: 0 },
        }, "n3", n3.measure, "right", compiler),
        object("shot", "createStageRoundProp", undefined, -1.3, muzzle.z - 0.8, 0, 0, { model: "sixPounder" }),
        { ...object("limber", "createLimber", undefined, 0, -5.2, 0), fixed: true },
      ],
    };
  },
);
