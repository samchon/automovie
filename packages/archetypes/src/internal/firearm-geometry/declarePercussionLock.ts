import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A percussion lock on the right of the breech: the nipple a cap sits on and
 * the side hammer behind it.
 *
 * @param breech The breech's place along the gun.
 */
export function declarePercussionLock(
  breech: number,
): IFirearmMechanism<
  AutoMovieArchetypeStagePercussionRifle.Lock,
  StagePeriodGunConstructionDimension
> {
  const steel: string = "#55595f";
  return {
    parts: [
      {
        id: "nipple",
        color: steel,
        shape: { type: "cylinder", radius: 0.003, height: 0.012 },
      },
      {
        id: "hammer",
        color: steel,
        shape: { type: "box", width: 0.008, height: 0.045, depth: 0.01 },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: 0.012, y: 0.004, z: breech + 0.01 },
        },
        child: { part: "nipple", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: 0.014, y: 0.01, z: breech - 0.025 },
        },
        child: { part: "hammer" },
      },
    ],
    joints: [],
    sites: [
      {
        id: "nipple",
        kind: "socket",
        at: { part: "nipple", align: { y: "max" } },
      },
      {
        id: "hammer",
        kind: "surface",
        direction: "normal",
        at: {
          part: "hammer",
          offset: { y: 0.024 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
