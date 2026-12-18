import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_LOCK_ESTIMATES } from "../stage-mechanisms/LONG_GUN_LOCK_ESTIMATES";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { sumDrawnSizes } from "./sumDrawnSizes";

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
  const front: number = sumDrawnSizes(lever.ahead, [1, pull]);
  const loop: number = sumDrawnSizes(lever.ahead - lever.loop, [1, pull]);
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
            offset: { y: lever.spur, z: lever.lean - lever.back },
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
          ratio: lever.hammer / lever.swing,
        },
      },
    ],
    sites: [],
  };
}
