import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { larger } from "../authored-measures/larger";
import type { ILongGunLockSizesBolt } from "../stage-mechanisms/ILongGunLockSizesBolt";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A bolt action's bolt behind the breech and the magazine's opening in the
 * receiver's top. The handle lifts about the bore's axis, and the bolt then
 * draws back by its stroke. Its lugs lock it in until the handle is all the way
 * up, and the handle comes down again only with the bolt home.
 */
export function declareBoltAction(
  bolt: ILongGunLockSizesBolt,
  color: string,
): IFirearmMechanism<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
> {
  const { reach, stroke, lift, radius, handle, body, knob, well, floor } = bolt;
  const breech = { part: "receiver", align: { z: "max" } } as const;
  const length = sum<AutoMovieArchetypeLongGun.Dimension>(stroke, body);
  const root = difference(knob, length);
  return {
    parts: [
      {
        id: "bolt",
        color,
        shape: {
          type: "strut",
          radius,
          from: { ...breech, offset: { z: scaled(-1, length) } },
          to: breech,
        },
      },
      {
        id: "bolt-handle",
        color,
        shape: {
          type: "strut",
          radius: handle,
          from: { ...breech, offset: { z: root } },
          to: { ...breech, offset: { x: scaled<AutoMovieArchetypeLongGun.Dimension>(-1, reach), z: root } },
        },
      },
    ],
    fits: [{ parts: ["bolt", "bolt-handle"], depth: larger(radius, handle) }],
    connections: [],
    joints: [
      {
        id: "bolt",
        kind: "hinge",
        at: {
          ...breech,
          offset: { z: root },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        travel: lift,
        carries: [],
      },
      {
        id: "boltSlide",
        kind: "slider",
        at: {
          part: "bolt-handle",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: stroke,
        carries: ["bolt", "bolt-handle"],
        rides: "bolt",
      },
    ],
    sites: [
      {
        id: "magazine",
        at: {
          ...breech,
          offset: { y: well, z: scaled<AutoMovieArchetypeLongGun.Dimension>(-0.5, stroke) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        depth: sum<AutoMovieArchetypeLongGun.Dimension>(well, floor),
      },
    ],
    rig: {
      couplings: [
        {
          type: "latch",
          id: "boltLugs",
          locked: { of: "boltSlide" },
          by: { of: "bolt" },
          free: { least: lift, most: lift },
        },
        {
          type: "latch",
          id: "boltRaceway",
          locked: { of: "bolt" },
          by: { of: "boltSlide" },
          free: { least: 0, most: 0 },
        },
      ],
    },
  };
}
