import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStandingLamp } from "../../props/household/AutoMovieArchetypeStandingLamp";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { LIGHT_BASE } from "./LIGHT_BASE";
import { LIGHT_SHADE_MASS } from "./LIGHT_SHADE_MASS";
import { LIGHT_STEM } from "./LIGHT_STEM";
import { drawLight } from "./drawLight";

/** A round base plate, a stem up to the lampholder and a shade round it. */
export function createStandingLampArchetype(
  params: AutoMovieArchetypeStandingLamp.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStandingLamp.Affordance,
  AutoMovieArchetypeStandingLamp.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLight(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { overall, stem, base, height, shade, mass } = dimensions.value
    .values as Readonly<
    Record<AutoMovieArchetypeStandingLamp.Dimension, number>
  >;
  const plate: number = sumArchetypeTerms([LIGHT_BASE, base]);
  const foot: number = sumArchetypeTerms([0.5, base]);
  const post: number = sumArchetypeTerms([LIGHT_STEM, base]);
  const hem: number = sumArchetypeTerms([1, overall], [-1, height]);
  const shaded: number = sumArchetypeTerms([0.5, shade]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: params.kind === "tableLamp" ? "table lamp" : "floor lamp",
    dimensions: dimensions.value,
    parts: [
      {
        id: "base",
        shape: {
          type: "strut",
          radius: foot,
          from: { part: null },
          to: { part: null, offset: { y: plate } },
        },
        color: "#b8bbbe",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: post,
          from: { part: null, offset: { y: plate } },
          to: { part: null, offset: { y: stem } },
        },
        color: "#b8bbbe",
      },
      {
        id: "shade",
        shape: {
          type: "strut",
          radius: shaded,
          from: { part: null, offset: { y: hem } },
          to: { part: null, offset: { y: overall } },
        },
        color: "#efece4",
        mass: LIGHT_SHADE_MASS[params.kind],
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
        at: { part: null, offset: { y: stem } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
