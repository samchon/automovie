import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeInfusionStand } from "../../props/equipment/AutoMovieArchetypeInfusionStand";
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
  const reach: number = (width - castor) / 2;
  const spokes = Array.from({ length: legs }, (_, k) => ({
    leg: `leg${k}`,
    castor: `castor${k}`,
    turn: { y: (360 * k) / legs },
  }));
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
            parts: spokes.flatMap(
              (spoke) =>
                [
                  {
                    id: spoke.leg,
                    shape: {
                      type: "strut",
                      radius: leg / 2,
                      from: { part: null, offset: { y: hub } },
                      to: {
                        part: null,
                        offset: { y: hub },
                        turn: spoke.turn,
                        reach: { z: reach },
                      },
                    },
                    color: mobilityAidConstructionMetal,
                  },
                  {
                    id: spoke.castor,
                    shape: { type: "sphere", radius: castor / 2 },
                    color: "#2c2f33",
                  },
                ] as const,
            ),
            connections: spokes.map((spoke) => ({
              parent: {
                part: null,
                offset: { y: castor / 2 },
                turn: spoke.turn,
                reach: { z: reach },
              },
              child: { part: spoke.castor },
            })),
            physics: { mass: base, material: "composite", acoustic: "wood" },
          },
        },
      },
      {
        id: "outerTube",
        shape: {
          type: "strut",
          radius: diameter / 2,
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
    physics: { mass: mass - base, material: "composite", acoustic: "wood" },
  });
}
