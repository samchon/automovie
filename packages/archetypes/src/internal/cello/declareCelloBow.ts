import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeCello.Dimension;

/** A cello bow lying along `X`, hair down and the frog at `-X`. */
export function declareCelloBow(
  params: AutoMovieArchetypeCello.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const length = { dimension: "length" } as const;
  const stickDiameter = { dimension: "stickDiameter" } as const;
  const hairDrop = { dimension: "hairDrop" } as const;
  const frogLength = { dimension: "frogLength" } as const;
  const mass = { dimension: "mass" } as const;
  const front = mul(0.5, length);
  const back = mul(-0.5, length);
  const thin = mul(0.2, stickDiameter);
  const hairLength = sub(length, frogLength);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "celloBow",
    name: "cello bow",
    draw,
    stands: true,
    parts: [
      roundPart("stick", mul(0.5, stickDiameter), length, "#4a1f0c"),
      boxPart("hair", hairLength, thin, stickDiameter, "#e8e4d6"),
      boxPart("frog", frogLength, hairDrop, stickDiameter, "#17110d"),
      boxPart("tipHead", stickDiameter, hairDrop, stickDiameter, "#e9e9ec"),
    ],
    connections: [
      placeAt("stick", { x: back, y: add(hairDrop, mul(0.5, stickDiameter)) }, undefined, { z: -90 }),
      placeAt("hair", { x: add(back, frogLength) }, { x: "min", y: "min" }),
      placeAt("frog", { x: back }, { x: "min", y: "min" }),
      placeAt("tipHead", { x: front }, { x: "max", y: "min" }),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "frog",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: add(hairDrop, stickDiameter),
        length: frogLength,
      },
      {
        id: "hair",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "hair",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thin,
        length: hairLength,
      },
      {
        id: "tip",
        kind: "socket",
        direction: "along",
        at: {
          part: "tipHead",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "wood" },
  };
}
