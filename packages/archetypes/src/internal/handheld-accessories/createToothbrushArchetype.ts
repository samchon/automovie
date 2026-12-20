import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";


/**
 * A toothbrush lying along `+Z`: a round handle from its butt and, as wide as
 * the handle, the bristle head that ends it.
 */
export function createToothbrushArchetype(
  params: AutoMovieArchetypeToothbrush.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeToothbrush.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const neck = { operator: "-", left: length, right: headLength } as const;
  const radius = { operator: "*", left: 0.5, right: width } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.toothbrush,
    draw: drawCareItem("toothbrush", params, seed),
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: neck } },
        },
        color: "#3f8fc4",
      },
      {
        id: "head",
        shape: { type: "box", width, height: headHeight, depth: headLength },
        color: "#eef2f5",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: length } },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: neck,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "head", align: { y: "max" } },
        width,
        depth: headLength,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
