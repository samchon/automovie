import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHalter } from "../../models/animals/equine/AutoMovieArchetypeHalter";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { EQUINE_HALTER_MASS } from "./EQUINE_HALTER_MASS";
import { EQUINE_HALTER_NOSEBAND } from "./EQUINE_HALTER_NOSEBAND";
import { EQUINE_HALTER_STRAP } from "./EQUINE_HALTER_STRAP";

/** Two square strap loops round the head and a cheek strap down each side. */
export function declareHalter(
  { length, radius }: AutoMovieArchetypeHalter.IHead,
  params: AutoMovieArchetypeHalter.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHalter.Affordance,
  AutoMovieArchetypeHalter.Dimension
> {
  const { width, thickness } = EQUINE_HALTER_STRAP;
  const nose = length * EQUINE_HALTER_NOSEBAND;
  const across = (layers: number) => 2 * radius + layers * thickness;
  const out = (sign: number) => sign * radius;
  const color: string = "#5a3a22";
  /** The strap's inner face meets the head's radius on its side. */
  const face = (
    sign: number,
    axis: "x" | "z",
    y: number,
  ): Pick<IBoxRow, "on" | "by"> => {
    const side = sign > 0 ? "min" : "max";
    const reach: number = out(sign);
    return axis === "x"
      ? { on: { part: null, offset: { x: reach, y } }, by: { x: side } }
      : { on: { part: null, offset: { y, z: reach } }, by: { z: side } };
  };
  const straps: readonly IBoxRow[] = [
    ...(
      [
        ["crown", 0],
        ["noseband", nose],
      ] as const
    ).flatMap(([loop, y]) =>
      ([1, -1] as const).flatMap(
        (sign): IBoxRow[] => [
          {
            id: `${loop}-${sign > 0 ? "ventral" : "dorsal"}`,
            color,
            size: [across(2), width, thickness],
            ...face(sign, "z", y),
          },
          {
            id: `${loop}-${sign > 0 ? "left" : "right"}`,
            color,
            size: [thickness, width, across(0)],
            ...face(sign, "x", y),
          },
        ],
      ),
    ),
    ...([1, -1] as const).map(
      (sign): IBoxRow => ({
        id: `cheek-${sign > 0 ? "left" : "right"}`,
        color,
        size: [thickness, nose - width, width],
        on: { part: null, offset: { x: out(sign), y: width / 2 } },
        by: { x: sign > 0 ? "min" : "max", y: "min" },
      }),
    ),
  ];
  const { parts, connections } = declareBoxes(straps);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "halter",
    name: "halter",
    draw: {
      family: "halter",
      units: { length: "m", radius: "m" },
      fixed: { length, radius },
      limits: {
        length: {
          unit: "m", minimum: width / EQUINE_HALTER_NOSEBAND, maximum: null,
          required: true, open: "minimum", source: "The cheek has positive length between both loops.",
        },
        radius: {
          unit: "m", minimum: width / 2, maximum: null, required: true,
          source: "The cheek strap fits within the side of the head.",
        },
      },
    },
    parts,
    connections,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "crown-dorsal",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: thickness,
      },
      { id: "seat", kind: "socket", at: { part: null } },
    ],
    physics: { mass: EQUINE_HALTER_MASS, material: "leather" },
  };
}
