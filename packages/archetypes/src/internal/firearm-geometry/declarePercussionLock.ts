import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * Authored turn of the hammer from its rest on the nipple back to full cock,
 * degrees.
 */
const FULL_COCK: number = 50;

/** Authored radius of the hammer's spur, metres. */
const SPUR: number = 0.003;

/**
 * A percussion lock on the right of the breech, toward `-X`: the nipple a cap
 * sits on and the side hammer, which rests with its nose on the nipple and is
 * drawn back by the thumb on its spur.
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
  const pivot = {
    part: null,
    offset: { x: -0.014, y: -0.012, z: breech - 0.03 },
  } as const;
  const head = {
    part: null,
    offset: { x: -0.014, y: 0.036, z: breech - 0.012 },
  } as const;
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
        shape: { type: "strut", radius: 0.004, from: pivot, to: head },
      },
      {
        id: "hammer-nose",
        color: steel,
        shape: {
          type: "strut",
          radius: 0.004,
          from: head,
          to: { part: "nipple", align: { y: "max" } },
        },
      },
      {
        id: "hammer-spur",
        color: steel,
        shape: {
          type: "strut",
          radius: SPUR,
          from: head,
          to: {
            part: null,
            offset: { x: -0.014, y: 0.044, z: breech - 0.03 },
          },
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: -0.012, y: 0.004, z: breech + 0.01 },
        },
        child: { part: "nipple", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "cock",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: FULL_COCK,
        carries: ["hammer", "hammer-nose", "hammer-spur"],
        rides: null,
      },
    ],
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
          part: "hammer-spur",
          align: { y: "max" },
          axes: "model",
          offset: { y: SPUR },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
