import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A fishing rod standing on its butt, gripped round its handle and casting from
 * its tip. The blank bends between the tip and the handle.
 *
 * @todo A blank thins from its handle to its tip and bends most near the tip.
 *   The compiler bends only a bar of one thickness; a bend over a tapering bar
 *   replaces the even blank.
 */
export function createFishingRodArchetype(
  params: AutoMovieArchetypeFishingRod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFishingRod.Affordance,
  LongImplementDrawDimension
> {
  const length = quantity<LongImplementDrawDimension>("length");
  const shaftDiameter = quantity<LongImplementDrawDimension>("shaftDiameter");
  const gripLength = quantity<LongImplementDrawDimension>("gripLength");
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "fishingRod",
    draw: drawLongImplement("fishingRod", params, seed),
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: scaled(0.5, shaftDiameter),
          from: { part: null },
          to: { part: null, offset: { y: gripLength } },
        },
        color: "#b58a5a",
        density: MATERIAL_DENSITIES.cork,
      },
      {
        // From the free end down, since the last link stays with the handle.
        id: "rod",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("blankDiameter")),
          from: { part: null, offset: { y: length } },
          to: { part: null, offset: { y: gripLength } },
        },
        color: "#2c2f33",
        density: MATERIAL_DENSITIES.epoxyGlassFibre,
      },
    ],
    bends: [
      {
        id: "bend",
        part: "rod",
        length: difference(length, gripLength),
        about: { x: 1, y: 0, z: 0 },
        shortest: params.bend?.shortest ?? 0.5,
        longest: params.bend?.longest ?? 0.2,
        halvings: params.bend?.halvings ?? 5,
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: gripLength,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        materialPart: "rod",
        at: {
          part: "rod",
          align: { y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 } },
          axes: "model",
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
