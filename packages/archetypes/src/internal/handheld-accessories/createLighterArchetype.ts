import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLighter } from "../../props/household/AutoMovieArchetypeLighter";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  // The wheel's radius is a share of the case depth, and the body is what the
  // wheel's diameter leaves of the height.
  const wheel: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.3, powers: { depth: 1 } }] },
    { depth },
  );
  const body: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -2, powers: { wheel: 1 } },
      ],
    },
    { height, wheel },
  );
  const side: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.2, powers: { width: 1 } }] },
    { width },
  );
  const axle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.1, powers: { depth: 1 } }] },
    { depth },
  );
  const valve: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.25, powers: { depth: 1 } }] },
    { depth },
  );
  const flame = {
    y: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 2, powers: { wheel: 1 } }, { factor: 0.015 }] },
      { wheel },
    ),
    z: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.3, powers: { depth: 1 } }] },
      { depth },
    ),
  };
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
          from: { ...top, offset: { x: sumArchetypeTerms([-1, side]), y: wheel, z: axle } },
          to: { ...top, offset: { x: side, y: wheel, z: axle } },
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
          offset: { y: wheel, z: axle },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 90,
        carries: ["wheel"],
      },
      {
        id: "valve",
        kind: "button",
        at: { ...top, offset: { z: valve } },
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
        at: { ...top, offset: flame },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
