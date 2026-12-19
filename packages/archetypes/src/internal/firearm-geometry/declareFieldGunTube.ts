import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_ESTIMATES } from "./FIELD_GUN_ESTIMATES";
import { FIELD_GUN_TUBE } from "./FIELD_GUN_TUBE";

/**
 * The 6-pdr's bronze tube about its trunnions' axis, its muzzle toward `+Z`.
 *
 * Its centre of mass lies behind the trunnions by the measured preponderance,
 * the weight its breech bears on a support at the rear of the base-ring.
 */
export function declareFieldGunTube(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
): IAutoMovieModelDeclaration {
  const front: number = FIELD_GUN_TUBE.trunnionToFace;
  const ring: number = FIELD_GUN_TUBE.baseRing - front;
  const end: number = FIELD_GUN_TUBE.whole - front;
  const across: number =
    FIELD_GUN_TUBE.rimbases / 2 + FIELD_GUN_TUBE.trunnionLength;
  const color: string = "#8c6a3a";
  return {
    name: "tube",
    dimensions,
    parts: [
      {
        id: "breech",
        color,
        shape: {
          type: "strut",
          radius: FIELD_GUN_TUBE.breech / 2,
          from: { part: null, offset: { z: -ring } },
          to: { part: null },
        },
      },
      {
        id: "cascabel",
        color,
        shape: {
          type: "strut",
          radius: (FIELD_GUN_TUBE.breech / 2) * FIELD_GUN_ESTIMATES.cascabel,
          from: { part: null, offset: { z: -end } },
          // Up to the base ring, where the breech starts.
          to: { part: "breech", align: { y: "min" } },
        },
      },
      {
        id: "chase",
        color,
        shape: {
          type: "strut",
          radius: FIELD_GUN_TUBE.swell / 2,
          from: { part: null },
          to: { part: null, offset: { z: front } },
        },
      },
      {
        id: "trunnions",
        color,
        shape: {
          type: "strut",
          radius: FIELD_GUN_TUBE.trunnion / 2,
          from: { part: null, offset: { x: -across } },
          to: { part: null, offset: { x: across } },
        },
      },
    ],
    physics: {
      mass: FIELD_GUN_TUBE.mass,
      material: "composite",
      acoustic: "metal",
      balance: {
        at: {
          part: null,
          offset: {
            z: (-FIELD_GUN_TUBE.preponderance * ring) / FIELD_GUN_TUBE.mass,
          },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        against: ["breech", "cascabel"],
      },
    },
  };
}
