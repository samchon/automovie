import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

/**
 * The crimped prong from the bend to its tip: each corner's place along the pin
 * and across it, as shares of the length and the width.
 */
const CRIMPS = [
  { along: 0.35, across: -0.5 },
  { along: 0.45, across: -0.2 },
  { along: 0.55, across: -0.5 },
  { along: 0.65, across: -0.2 },
  { along: 0.75, across: -0.5 },
  { along: 1, across: -0.3 },
] as const;

/** A bent wire lying flat, its bend at Z zero and its two prongs along `+Z`. */
export function createBobbyPin(
  params: AutoMovieArchetypeHairClip.IBobbyParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHairClip.Affordance,
  AutoMovieArchetypeHairClip.Dimension
> {
  const width = quantity("width");
  const length = quantity("length");
  const thickness = quantity("thickness");
  const tube = scaled(0.5, thickness);
  const half = scaled(0.5, width);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bobbyPin",
    name: "bobby pin",
    draw: {
      family: "hairClip",
      units: HAIR_CLIP_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "bobbyPin", options: HAIR_CLIP_LIMITS } },
      constraints: [
        {
          terms: { length: 0.35, width: -0.5 },
          minimum: 0,
          reason: "The prongs run on past the bend.",
        },
        {
          terms: { width: 1, thickness: -2 },
          minimum: 0,
          reason: "The bend leaves room for hair between the prongs.",
        },
      ],
    },
    parts: [
      {
        id: "wire",
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            { x: half, y: length, z: 0 },
            {
              center: { x: 0, y: half },
              radii: { x: half, y: half },
              from: 0,
              to: -180,
              segments: 12,
            },
            ...CRIMPS.map(({ along, across }) => ({
              x: scaled(across, width),
              y: scaled(along, length),
              z: 0,
            })),
          ],
        },
        color: "#2b2620",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: tube }, turn: { x: 90 } },
        child: { part: "wire" },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: tube },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        id: "tip",
        kind: "socket",
        at: {
          part: null,
          offset: { y: tube, z: length },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
