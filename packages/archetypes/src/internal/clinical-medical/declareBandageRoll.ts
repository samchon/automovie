import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { mul } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** A bandage roll lying with its axis along `X` and its tail drawn to `+Z`. */
export function declareBandageRoll(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const coreDiameter = { dimension: "coreDiameter" } as const;
  const width = { dimension: "width" } as const;
  const tailLength = { dimension: "tailLength" } as const;
  const tailThickness = { dimension: "tailThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bandageRoll",
    name: "bandage roll",
    draw,
    stands: true,
    parts: [
      roundPart("roll", radius, width, "#efe9da", mul(0.5, coreDiameter)),
      boxPart("tail", width, tailThickness, tailLength, "#efe9da"),
    ],
    connections: [
      placeAt("roll", { x: mul(-0.5, width), y: radius }, undefined, { z: -90 }),
      placeAt("tail", {}, { y: "min", z: "min" }),
    ],
    sites: [
      {
        id: "rollCore",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "roll",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: width,
      },
      {
        id: "tailEnd",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "tail",
          align: { z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tailThickness,
        length: width,
      },
    ],
    physics: { mass, material: "fabric" },
  };
}
