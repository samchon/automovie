import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import type { IFieldGunSizes } from "./IFieldGunSizes";
import { declareBoredTube } from "./declareBoredTube";

/**
 * A field gun's tube about its trunnions' axis, its muzzle toward `+Z`.
 *
 * Its centre of mass lies behind the trunnions by its preponderance,
 * the weight its breech bears on a support at the rear of the base-ring. The
 * bore runs its own length into the breech.
 */
export function declareFieldGunTube(
  location: IAutoMovieCompilerLocation | undefined,
  build: AutoMovieArchetypeCannon.IFieldGunBuild,
  sizes: IFieldGunSizes,
  color: string,
): IAutoMovieModelDeclaration {
  const { tube } = build;
  const front: number = tube.trunnionToFace;
  const ring: number = tube.baseRing - front;
  const end: number = sizes.length - front;
  const across: number =
    0.5 * tube.rimbases + tube.trunnionLength;
  const breech: number = 0.5 * tube.breech;
  const trunnionRadius: number = 0.5 * tube.trunnion;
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
        sizes.bore,
        tube.baseRing - tube.boreLength,
        ring,
      ),
      {
        id: "cascabel",
        color,
        shape: {
          type: "strut",
          radius: build.cascabel * breech,
          from: { part: null, offset: { z: -end } },
          // Up to the base ring, where the breech starts.
          to: { part: "breech", align: { y: "min" } },
        },
      },
      {
        // The conical part ahead of the straight reinforce, from the trunnions to the face.
        id: "chase",
        color,
        shape: {
          type: "tube",
          segments: 30,
          radii: "face",
          stations: [
            { y: 0, outer: breech, inner: 0.5 * sizes.bore },
            { y: front, outer: 0.5 * tube.swell, inner: 0.5 * sizes.bore },
          ],
        },
      },
      // One on each side, anchored on the barrel's outer surface and seated by its radius.
      ...([1, -1] as const).map((side): IAutoMovieModelElement => ({
        id: side === 1 ? "trunnion-left" : "trunnion-right",
        color,
        shape: {
          type: "strut",
          radius: trunnionRadius,
          from: {
            part: "breech",
            align: { x: side > 0 ? "max" : "min", z: "max" },
            axes: "model",
            offset: { x: -side * trunnionRadius },
          },
          to: { part: null, offset: { x: side * across } },
        },
      })),
    ],
    // Each trunnion seats by its radius into the barrel where the breech meets the chase.
    fits: [{ parts: ["breech", "chase", "trunnion-left", "trunnion-right"], depth: trunnionRadius }],
    connections: [
      {
        parent: { part: null, offset: { z: -ring }, ...forward },
        child: { part: "breech" },
      },
      { parent: { part: null, ...forward }, child: { part: "chase" } },
    ],
    physics: {
      mass: tube.mass,
      material: "composite",
      acoustic: "metal",
      balance: {
        at: {
          about: { part: null },
          support: { part: null, offset: { z: -ring } },
          bears: tube.preponderance,
        },
        against: ["breech", "cascabel"],
      },
    },
  };
}
