import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePendantLamp } from "../../props/household/AutoMovieArchetypePendantLamp";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { LIGHT_CORD } from "./LIGHT_CORD";
import { drawLight } from "./drawLight";

/** A shade hanging mouth down on its cord from a ceiling hook at the origin. */
export function createPendantLampArchetype(
  params: AutoMovieArchetypePendantLamp.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePendantLamp.Affordance,
  AutoMovieArchetypePendantLamp.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLight("pendant", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { cord, height, shade, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypePendantLamp.Dimension, number>
  >;
  const mouth: number = sumArchetypeTerms([-1, cord], [-1, height]);
  const hung: number = sumArchetypeTerms([-1, cord]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "pendant",
    dimensions: dimensions.value,
    parts: [
      {
        id: "cord",
        shape: {
          type: "strut",
          radius: LIGHT_CORD,
          from: { part: null },
          to: { part: null, offset: { y: hung } },
        },
        color: "#2c2f33",
        density: 0.2,
      },
      {
        id: "shade",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, shade]),
          from: { part: null, offset: { y: mouth } },
          to: { part: null, offset: { y: hung } },
        },
        color: "#d9d4c7",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shade",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: shade,
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: {
          part: null,
          offset: { y: mouth },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      { id: "hook", kind: "hook", at: { part: null } },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
