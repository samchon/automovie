import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { combine } from "../model-laws/combine";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A percussion lock on the right of the breech: the nipple a cap sits on and
 * the side hammer behind it.
 *
 * @param breech The breech's place along the gun.
 */
export function declarePercussionLock(
  breech: number,
): IFirearmMechanism<AutoMovieArchetypeStagePercussionRifle.Lock> {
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
          offset: { x: 0.012, y: 0.004, z: combine([1, breech], [1, 0.01]) },
        },
        child: { part: "nipple", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: 0.014, y: 0.01, z: combine([1, breech], [-1, 0.025]) },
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
