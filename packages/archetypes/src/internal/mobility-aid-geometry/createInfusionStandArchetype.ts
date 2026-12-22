import { INFUSION_STAND_BANDS } from "./INFUSION_STAND_BANDS";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeInfusionStand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { INFUSION_STAND } from "./INFUSION_STAND";
import { drawMobilityAid } from "./drawMobilityAid";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";

/**
 * A mobile infusion stand: a weighted base of five legs on castors, an outer
 * tube to grip and an inner tube with the bag hook at its top.
 */
export function createInfusionStandArchetype(
  params: AutoMovieArchetypeInfusionStand.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInfusionStand.Affordance,
  AutoMovieArchetypeInfusionStand.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const { legs, castor, leg, outer, inner, base } = INFUSION_STAND;
  const hub = castor + leg / 2;
  // Out to the castors' axles, whose outer sides span the base's width.
  const reach = {
    operator: "*",
    left: 0.5,
    right: { operator: "-", left: { dimension: "width" }, right: castor },
  } as const;
  const rest = { operator: "-", left: mass, right: base } as const;
  return {
    type: "model", id: params.id ?? "mobilityAid", location: params.location,
    name: "infusion stand",
    draw: drawMobilityAid("infusionStand", params, seed),
    parts: [
      // The catalogue weighs the base apart from the whole stand.
      {
        id: "base",
        shape: {
          type: "assembly",
          model: {
            name: "infusion stand base",
            type: "model", id: "base", location: params.location,
            draw: {
              family: "infusionStandBase",
              units: { width: "m" },
              seed,
              bands: { width: INFUSION_STAND_BANDS.width },
            },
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
            physics: { mass: base, material: "composite", acoustic: "metal" },
          },
        },
      },
      {
        id: "outerTube",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: diameter },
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
    physics: { mass: rest, material: "composite", acoustic: "metal" },
  };
}
