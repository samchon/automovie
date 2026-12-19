import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeHalter } from "../../models/animals/equine/AutoMovieArchetypeHalter";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { EQUINE_HALTER_MASS } from "./EQUINE_HALTER_MASS";
import { EQUINE_HALTER_NOSEBAND } from "./EQUINE_HALTER_NOSEBAND";
import { EQUINE_HALTER_STRAP } from "./EQUINE_HALTER_STRAP";

/** Two square strap loops round the head and a cheek strap down each side. */
export function declareHalter(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHalter.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHalter.Affordance,
  AutoMovieArchetypeHalter.Dimension
> {
  const { length, radius } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHalter.Dimension, number>
  >;
  const { width, thickness } = EQUINE_HALTER_STRAP;
  const values = { length, radius };
  const nose: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: EQUINE_HALTER_NOSEBAND, powers: { length: 1 } }] },
    values,
  );
  /** Across the head, with the strap's thickness past it `layers` times. */
  const across = (layers: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 2, powers: { radius: 1 } },
          { factor: layers, powers: { thickness: 1 } },
        ],
      },
      { radius, thickness },
    );
  /** The head's radius out to one side. */
  const out = (sign: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { sign: 1, radius: 1 } }] },
      { sign, radius },
    );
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
            size: [thickness, width, across(1)],
            ...face(sign, "x", y),
          },
        ],
      ),
    ),
    ...([1, -1] as const).map(
      (sign): IBoxRow => ({
        id: `cheek-${sign > 0 ? "left" : "right"}`,
        color,
        size: [thickness, nose, width],
        on: { part: null, offset: { x: out(sign) } },
        by: { x: sign > 0 ? "min" : "max", y: "min" },
      }),
    ),
  ];
  const { parts, connections } = declareBoxes(straps);
  return {
    id,
    name: "halter",
    dimensions,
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
