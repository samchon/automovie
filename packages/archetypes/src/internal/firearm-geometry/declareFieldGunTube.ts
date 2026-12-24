import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_TUBE } from "./FIELD_GUN_TUBE";
import { declareBoredTube } from "./declareBoredTube";

/**
 * The 6-pdr's bronze tube about its trunnions' axis, its muzzle toward `+Z`.
 *
 * Its centre of mass lies behind the trunnions by the measured preponderance,
 * the weight its breech bears on a support at the rear of the base-ring. The
 * bore runs its read length into the breech.
 */
export function declareFieldGunTube(
  location: IAutoMovieCompilerLocation | undefined,
  shares: AutoMovieArchetypeCannon.IFieldGunBuild,
  color: string,
): IAutoMovieModelDeclaration {
  const front: number = FIELD_GUN_TUBE.trunnionToFace;
  const ring: number = FIELD_GUN_TUBE.baseRing - front;
  const end: number = FIELD_GUN_TUBE.whole - front;
  const across: number =
    0.5 * FIELD_GUN_TUBE.rimbases + FIELD_GUN_TUBE.trunnionLength;
  const breech: number = 0.5 * FIELD_GUN_TUBE.breech;
  // Where a trunnion's round end meets the round wall above and below its axis.
  const wall: number =
    0.5 * Math.sqrt(FIELD_GUN_TUBE.swell ** 2 - FIELD_GUN_TUBE.trunnion ** 2);
  const forward = {
    facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
  } as const;
  return {
    type: "model",
    location,
    id: "tube",
    name: "tube",
    draw: { family: "fieldGunTube", units: {} },
    parts: [
      declareBoredTube(
        "breech",
        color,
        breech,
        FIELD_GUN_TUBE.bore,
        FIELD_GUN_TUBE.baseRing - FIELD_GUN_TUBE.boreLength,
        ring,
      ),
      {
        id: "cascabel",
        color,
        shape: {
          type: "strut",
          radius: shares.cascabel * breech,
          from: { part: null, offset: { z: -end } },
          // Up to the base ring, where the breech starts.
          to: { part: "breech", align: { y: "min" } },
        },
      },
      {
        id: "chase",
        color,
        shape: {
          type: "tube",
          segments: 30,
          radii: "face",
          stations: [0, front].map((y) => ({
            y,
            outer: 0.5 * FIELD_GUN_TUBE.swell,
            inner: 0.5 * FIELD_GUN_TUBE.bore,
          })),
        },
      },
      // One on each side, from the tube's wall out.
      ...([1, -1] as const).map((side): IAutoMovieModelElement => ({
        id: side === 1 ? "trunnion-left" : "trunnion-right",
        color,
        shape: {
          type: "strut",
          radius: 0.5 * FIELD_GUN_TUBE.trunnion,
          from: { part: null, offset: { x: side * wall } },
          to: { part: null, offset: { x: side * across } },
        },
      })),
    ],
    connections: [
      {
        parent: { part: null, offset: { z: -ring }, ...forward },
        child: { part: "breech" },
      },
      { parent: { part: null, ...forward }, child: { part: "chase" } },
    ],
    physics: {
      mass: FIELD_GUN_TUBE.mass,
      material: "composite",
      acoustic: "metal",
      balance: {
        at: {
          about: { part: null },
          support: { part: null, offset: { z: -ring } },
          bears: FIELD_GUN_TUBE.preponderance,
        },
        against: ["breech", "cascabel"],
      },
    },
  };
}
