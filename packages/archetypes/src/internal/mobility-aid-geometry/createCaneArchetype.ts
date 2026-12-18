import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCane } from "../../props/equipment/AutoMovieArchetypeCane";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { CANE_HANDLE } from "./CANE_HANDLE";
import { drawMobilityAid } from "./drawMobilityAid";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";

/** An offset walking cane with a handle over its shaft and a downward floor tip. */
export function createCaneArchetype(
  params: AutoMovieArchetypeCane.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCane.Affordance,
  AutoMovieArchetypeCane.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMobilityAid("cane", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { height, diameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCane.Dimension, number>
  >;
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  // The handle's axis lies on the cane's top, so the shaft stops a radius short.
  const shaft: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -0.5, powers: { diameter: 1 } },
      ],
    },
    { height, diameter },
  );
  // The hand's room runs from the handle's rear end to its front.
  const hold: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: CANE_HANDLE },
        { factor: 0.5, powers: { diameter: 1 } },
      ],
    },
    { diameter },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "walking cane",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: shaft } },
        },
        color: mobilityAidConstructionMetal,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: {
            part: "shaft",
            align: { y: "max" },
            offset: { z: sumArchetypeTerms([-1, radius]) },
          },
          to: {
            part: "shaft",
            align: { y: "max" },
            offset: { z: CANE_HANDLE },
          },
        },
        color: "#2c2f33",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: diameter,
        length: hold,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
