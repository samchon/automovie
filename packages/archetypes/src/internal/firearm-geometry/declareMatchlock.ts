import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A matchlock's lock on the right of the breech: the pan, the serpentine behind
 * it and the match, which its upper jaw holds over the pan.
 *
 * @param breech The breech's place along the gun.
 */
export function declareMatchlock(
  breech: number,
): IFirearmMechanism<
  AutoMovieArchetypeStageMatchlock.Lock,
  StagePeriodGunConstructionDimension
> {
  const steel: string = "#55595f";
  return {
    parts: [
      {
        id: "pan",
        color: steel,
        shape: { type: "box", width: 0.02, height: 0.008, depth: 0.03 },
      },
      {
        id: "serpentine",
        color: steel,
        shape: { type: "box", width: 0.008, height: 0.07, depth: 0.012 },
      },
      {
        id: "match",
        color: "#3b2a1e",
        shape: {
          type: "strut",
          radius: 0.004,
          from: { part: "serpentine", align: { y: "max" } },
          to: { part: "pan", offset: { x: 0.002, y: 0.007 } },
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: 0.02, y: 0.005, z: breech + 0.02 },
        },
        child: { part: "pan" },
      },
      {
        parent: {
          part: null,
          offset: { x: 0.025, z: breech - 0.04 },
        },
        child: { part: "serpentine" },
      },
    ],
    joints: [],
    sites: [
      { id: "pan", kind: "socket", at: { part: "pan", align: { y: "max" } } },
      {
        id: "serpentine",
        kind: "surface",
        direction: "normal",
        at: {
          part: "serpentine",
          align: { x: "max" },
          offset: { y: -0.03 },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "match",
        kind: "surface",
        direction: "along",
        at: { part: "pan", offset: { x: 0.002, y: 0.007 } },
      },
    ],
  };
}
