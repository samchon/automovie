import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeInfusionStand } from "../../props/equipment/AutoMovieArchetypeInfusionStand";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { INFUSION_STAND } from "./INFUSION_STAND";
import { drawMobilityAid } from "./drawMobilityAid";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";

/**
 * A mobile infusion stand: a weighted base of five legs on castors, an outer
 * tube to grip and an inner tube with the bag hook at its top.
 */
export function createInfusionStandArchetype(
  params: AutoMovieArchetypeInfusionStand.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeInfusionStand.Affordance,
  AutoMovieArchetypeInfusionStand.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMobilityAid("infusionStand", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { height, diameter, width, mass } = dimensions.value
    .values as Readonly<
    Record<AutoMovieArchetypeInfusionStand.Dimension, number>
  >;
  const { legs, castor, leg, outer, inner, base } = INFUSION_STAND;
  const hub: number = castor + leg / 2;
  // The legs end where the castors stay within the base's width.
  const reach: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { width: 1 } }, { factor: -castor / 2 }] },
    { width },
  );
  // The assembly weighs the base, and the stand's own entry the rest.
  const rest: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { mass: 1 } }, { factor: -base }] },
    { mass },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "infusion stand",
    dimensions: dimensions.value,
    parts: [
      // The catalogue weighs the base apart from the whole stand.
      {
        id: "base",
        shape: {
          type: "assembly",
          model: {
            name: "infusion stand base",
            dimensions: dimensions.value,
            parts: [
              {
                id: "leg",
                shape: {
                  type: "strut",
                  radius: leg / 2,
                  from: { part: null, offset: { y: hub } },
                  to: {
                    part: null,
                    offset: { y: hub },
                    reach: { z: reach },
                  },
                },
                color: mobilityAidConstructionMetal,
              },
              {
                id: "castor",
                shape: { type: "sphere", radius: castor / 2 },
                color: "#2c2f33",
              },
            ],
            repeats: [
              {
                parts: ["leg", "castor"],
                course: { type: "circle" },
                count: legs,
              },
            ],
            connections: [
              {
                parent: {
                  part: null,
                  offset: { y: castor / 2 },
                  reach: { z: reach },
                },
                child: { part: "castor" },
              },
            ],
            physics: { mass: base, material: "composite", acoustic: "wood" },
          },
        },
      },
      {
        id: "outerTube",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, diameter]),
          from: { part: null, offset: { y: hub } },
          to: { part: null, offset: { y: hub + outer } },
        },
        color: mobilityAidConstructionMetal,
      },
      {
        id: "innerTube",
        shape: {
          type: "strut",
          radius: inner / 2,
          from: { part: "outerTube", align: { y: "max" } },
          to: { part: null, offset: { y: height } },
        },
        color: mobilityAidConstructionMetal,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "outerTube",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: diameter,
        length: outer,
      },
      {
        id: "hook",
        kind: "hook",
        at: { part: "innerTube", align: { y: "max" } },
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass: rest, material: "composite", acoustic: "wood" },
  });
}
