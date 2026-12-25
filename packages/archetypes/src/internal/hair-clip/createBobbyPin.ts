import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { bentByShare } from "../bending-parts/bentByShare";
import { touching } from "../contact-surfaces/touching";
import { HAIR_CLIP_BUILDS } from "./HAIR_CLIP_BUILDS";
import { HAIR_CLIP_COLORS } from "./HAIR_CLIP_COLORS";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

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
  const { spread, colors, build, ...sizes } = params;
  const { crimps } = { ...HAIR_CLIP_BUILDS.bobbyPin, ...build };
  const painted = { ...HAIR_CLIP_COLORS, ...colors };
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
      // Estimates, which stand until the author states the sizes.
      laws: {
        crimp: scaled(0.3, width),
      },
      limits: authoredLimits(HAIR_CLIP_UNITS, {
        crimp: "A crimp stands in from its prong.",
      }),
      constraints: [
        {
          terms: { length: crimps[0]?.along ?? 1, width: -0.5 },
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
            ...crimps.map(({ along, inward }) => ({
              x: difference(scaled(inward, quantity("crimp")), half),
              y: scaled(along, length),
              z: 0,
            })),
          ],
        },
        color: painted.wire,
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
