import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { bentByShare } from "../bending-parts/bentByShare";
import { touching } from "../contact-surfaces/touching";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

/**
 * The crimped prong from the bend to its tip: each corner's place along the pin
 * as a share of its length, and how much of the crimp it stands in from the
 * prong's own line.
 */
const CRIMPS = [
  { along: 0.35, inward: 0 },
  { along: 0.45, inward: 1 },
  { along: 0.55, inward: 0 },
  { along: 0.65, inward: 1 },
  { along: 0.75, inward: 0 },
  { along: 1, inward: 2 / 3 },
] as const;

/**
 * A bent wire lying flat, its bend at Z zero and its two prongs along `+Z`.
 *
 * With its `spread` stated the straight prong parts from the crimped one at the bend,
 * by the channel `spread`. Without it the wire is stiff.
 */
export function createBobbyPin(
  params: AutoMovieArchetypeHairClip.IBobbyParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHairClip.Affordance,
  AutoMovieArchetypeHairClip.Dimension
> {
  const { spread, ...sizes } = params;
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
      fixed: sizes,
      choices: { kind: { value: "bobbyPin", options: HAIR_CLIP_LIMITS } },
      laws: openLaws<AutoMovieArchetypeHairClip.Dimension>(sizes, {
        crimp: scaled(0.3, width),
      }),
      limits: statedLimits(sizes, HAIR_CLIP_UNITS, {
        crimp: "A crimp stands in from its prong.",
      }),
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
        {
          terms: { width: 1, crimp: -1, thickness: -1 },
          minimum: 0,
          reason: "A crimp stays off the straight prong.",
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
            },
            ...CRIMPS.map(({ along, inward }) => ({
              x: difference(scaled(inward, quantity("crimp")), half),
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
    // The half round between the prongs, past the straight one.
    ...bentByShare<AutoMovieArchetypeHairClip.Dimension>({
      name: "spread",
      part: "wire",
      about: { x: 0, y: 0, z: -1 },
      sag: spread,
      start: difference(length, half),
      length: scaled(Math.PI, half),
      held: "last",
    }),
    sites: touching([
      {
        id: "grip",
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
        at: {
          part: null,
          offset: { y: tube, z: length },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
