import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { QUOTIENT } from "../model-laws/QUOTIENT";
import { combine } from "../model-laws/combine";
import { LONG_GUN_LOCK_ESTIMATES } from "../stage-mechanisms/LONG_GUN_LOCK_ESTIMATES";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A lever action's lever under the grip, which swings down and forward, and the
 * hammer at the breech, which follows it back to full cock.
 *
 * @param pull The trigger's face along the gun.
 */
export function declareLeverAction(
  pull: number,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance> {
  const { lever } = LONG_GUN_LOCK_ESTIMATES;
  const color: string = "#2c2f33";
  const breech = { part: "receiver", align: { z: "max" } } as const;
  const front: number = combine([1, pull], [1, lever.ahead]);
  const loop: number = combine([1, front], [-1, lever.loop]);
  return {
    parts: [
      {
        id: "lever",
        color,
        shape: {
          type: "strut",
          radius: lever.radius,
          from: {
            part: null,
            offset: { y: -lever.drop, z: front },
          },
          to: {
            part: null,
            offset: { y: -lever.depth, z: loop },
          },
        },
      },
      {
        id: "hammer",
        color,
        shape: {
          type: "strut",
          radius: lever.radius,
          from: { ...breech, offset: { y: lever.rise, z: -lever.back } },
          to: {
            ...breech,
            offset: {
              y: lever.spur,
              z: combine([1, lever.lean], [-1, lever.back]),
            },
          },
        },
      },
    ],
    connections: [],
    joints: [
      {
        id: "lever",
        kind: "hinge",
        at: {
          part: "lever",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: lever.swing,
        carries: ["lever"],
        rides: null,
      },
      {
        id: "hammer",
        kind: "hinge",
        at: {
          part: "hammer",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: lever.hammer,
        carries: ["hammer"],
        rides: null,
        follows: {
          type: "ratio",
          id: "lever",
          ratio: AutoMovieCoreModelCompiler.derive(QUOTIENT, {
            a: lever.hammer,
            b: lever.swing,
          }),
        },
      },
    ],
    sites: [],
  };
}
