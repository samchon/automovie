import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWalker } from "../../props/equipment/AutoMovieArchetypeWalker";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { drawMobilityAid } from "./drawMobilityAid";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";

/**
 * A four-legged walking frame with a hand grip along each side and a bar across
 * its front, open toward the user at `-Z`.
 */
export function createWalkerArchetype(
  params: AutoMovieArchetypeWalker.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWalker.Affordance,
  AutoMovieArchetypeWalker.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMobilityAid("walker", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { height, width, depth, diameter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeWalker.Dimension, number>>;
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  // The legs stand one tube radius inside the frame's footprint and end one
  // below its height.
  const inside = (factor: number, span: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor, powers: { span: 1 } },
          { factor: -0.5, powers: { diameter: 1 } },
        ],
      },
      { span, diameter },
    );
  const x: number = inside(0.5, width);
  const z: number = inside(0.5, depth);
  const right: number = sumArchetypeTerms([-1, x]);
  const backZ: number = sumArchetypeTerms([-1, z]);
  const top: number = inside(1, height);
  const run: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 2, powers: { z: 1 } }] },
    { z },
  );
  const grips = [
    { id: "leftGrip", back: "legBackLeft", front: "legFrontLeft" },
    { id: "rightGrip", back: "legBackRight", front: "legFrontRight" },
  ] as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "walking frame",
    dimensions: dimensions.value,
    parts: [
      ...(
        [
          { id: "legFrontLeft", foot: { x, z } },
          { id: "legFrontRight", foot: { x: right, z } },
          { id: "legBackLeft", foot: { x, z: backZ } },
          { id: "legBackRight", foot: { x: right, z: backZ } },
        ] as const
      ).map(
        ({ id, foot }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius,
              from: { part: null, offset: foot },
              to: { part: null, offset: { ...foot, y: top } },
            },
            color: mobilityAidConstructionMetal,
          }) as const,
      ),
      {
        id: "front",
        shape: {
          type: "strut",
          radius,
          from: { part: "legFrontRight", align: { y: "max" } },
          to: { part: "legFrontLeft", align: { y: "max" } },
        },
        color: mobilityAidConstructionMetal,
      },
      ...grips.map(
        ({ id, back, front }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius,
              from: { part: back, align: { y: "max" } },
              to: { part: front, align: { y: "max" } },
            },
            color: "#2c2f33",
          }) as const,
      ),
    ],
    sites: [
      ...grips.map(
        ({ id }) =>
          ({
            id,
            kind: "handle",
            symmetry: "round",
            at: {
              part: id,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            grip: "power",
            aperture: diameter,
            length: run,
          }) as const,
      ),
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
