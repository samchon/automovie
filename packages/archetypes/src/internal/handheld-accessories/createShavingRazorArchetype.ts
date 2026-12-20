import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

/**
 * A razor lying along `+Z` from its butt on a round handle, the cartridge's
 * shaving face up.
 */
export function createShavingRazorArchetype(
  params: AutoMovieArchetypeShavingRazor.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShavingRazor.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const width = { dimension: "width" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const headWidth = { dimension: "headWidth" } as const;
  const handle = { operator: "-", left: length, right: headLength } as const;
  const radius = { operator: "*", left: 0.5, right: width } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.razor,
    draw: drawCareItem("razor", params, seed),
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: {
            part: null,
            offset: { y: radius, z: handle },
          },
        },
        color: "#2c2f33",
      },
      {
        id: "head",
        shape: {
          type: "box",
          width: headWidth,
          height: headHeight,
          depth: headLength,
        },
        color: "#b9bcc0",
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
        length: handle,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "head", align: { y: "max" } },
        width: headWidth,
        depth: headLength,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
