import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

/** A pocket comb with its length along `+Z`, a spine over one block of teeth. */
export function createCombArchetype(
  params: AutoMovieArchetypeComb.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeComb.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const spine = { operator: "*", left: 0.4, right: width } as const;
  const teeth = { operator: "*", left: 0.6, right: width } as const;
  const tine = { operator: "*", left: 0.6, right: thickness } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.comb,
    draw: drawCareItem("comb", params, seed),
    parts: [
      {
        id: "spine",
        shape: {
          type: "box",
          width: thickness,
          height: spine,
          depth: length,
        },
        color: "#3a3a3a",
      },
      {
        id: "teeth",
        shape: {
          type: "box",
          width: tine,
          height: teeth,
          depth: length,
        },
        color: "#4a4a4a",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "teeth", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "teeth", align: { y: "max" } },
        child: { part: "spine", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "spine",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "lateral",
        aperture: thickness,
        length,
      },
      {
        id: "face",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "teeth",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
