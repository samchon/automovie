import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLighter } from "../../props/household/AutoMovieArchetypeLighter";
import { drawSmoking } from "./drawSmoking";

/** A pocket lighter standing on its base, its spark wheel across the top. */
export function createLighterArchetype(
  params: AutoMovieArchetypeLighter.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLighter.Affordance,
  AutoMovieArchetypeLighter.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawSmoking("lighter", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const {
    width,
    length: height,
    diameter: depth,
    mass,
  } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeLighter.Dimension, number>
  >;
  const wheel: number = depth * 0.3;
  const body: number = height - 2 * wheel;
  const top = { part: "body", align: { y: "max" } } as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: `lighter ${dimensions.value.choices.model}`,
    dimensions: dimensions.value,
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height: body, depth },
        color: "#c0392b",
      },
      {
        id: "wheel",
        shape: {
          type: "strut",
          radius: wheel,
          from: {
            ...top,
            offset: { x: -width * 0.2, y: wheel, z: depth * 0.1 },
          },
          to: { ...top, offset: { x: width * 0.2, y: wheel, z: depth * 0.1 } },
        },
        color: "#8a8d91",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    joints: [
      {
        id: "wheel",
        kind: "knob",
        at: {
          ...top,
          offset: { y: wheel, z: depth * 0.1 },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 90,
        carries: ["wheel"],
      },
      {
        id: "valve",
        kind: "button",
        at: { ...top, offset: { z: -depth * 0.25 } },
        travel: 0.003,
        carries: [],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: depth,
        length: body,
      },
      {
        id: "flame",
        kind: "socket",
        direction: "along",
        at: { ...top, offset: { y: 2 * wheel + 0.015, z: depth * 0.3 } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
