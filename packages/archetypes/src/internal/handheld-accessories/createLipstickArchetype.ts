import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeLipstick } from "../../models/props/equipment/AutoMovieArchetypeLipstick";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

/** A lipstick case lying along `+Z`, its bullet out of its far end. */
export function createLipstickArchetype(
  params: AutoMovieArchetypeLipstick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLipstick.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const caseLength = { dimension: "caseLength" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const exposure = { dimension: "exposure" } as const;
  const tipDiameter = { dimension: "tipDiameter" } as const;
  const bullet = { operator: "*", left: 0.5, right: tipDiameter } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.lipstick,
    draw: drawCareItem("lipstick", params, seed),
    parts: [
      {
        id: "case",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: width },
          from: { part: null },
          to: { part: null, offset: { z: caseLength } },
        },
        color: "#1d1f22",
      },
      {
        id: "bullet",
        shape: {
          type: "strut",
          radius: bullet,
          from: { part: "case", align: { y: "max" } },
          to: {
            part: "case",
            align: { y: "max" },
            offset: { y: exposure },
          },
        },
        color: "#b22234",
      },
    ],
    stands: true,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "case",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: width,
        length: caseLength,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: {
          part: "bullet",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
