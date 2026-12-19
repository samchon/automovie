import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { combine } from "../model-laws/combine";
import { LONG_GUN_LOCK_ESTIMATES } from "../stage-mechanisms/LONG_GUN_LOCK_ESTIMATES";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A bolt action's bolt behind the breech and the magazine's opening in the
 * receiver's top. The handle lifts about the bore's axis, and the bolt then
 * draws back by its stroke.
 */
export function declareBoltAction(): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance> {
  const { reach, stroke, lift, radius, handle, body, knob, well } =
    LONG_GUN_LOCK_ESTIMATES.bolt;
  const color: string = "#2c2f33";
  const breech = { part: "receiver", align: { z: "max" } } as const;
  const root: number = combine([1, knob], [-1, stroke], [-1, body]);
  return {
    parts: [
      {
        id: "bolt",
        color,
        shape: {
          type: "strut",
          radius,
          from: { ...breech, offset: { z: combine([-1, stroke], [-1, body]) } },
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
          to: { ...breech, offset: { x: -reach, z: root } },
        },
      },
    ],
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
        kind: "socket",
        at: {
          ...breech,
          offset: { y: well, z: combine([-0.5, stroke]) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
