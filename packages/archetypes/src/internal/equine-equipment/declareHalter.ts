import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeHalter } from "../../animals/equine/AutoMovieArchetypeHalter";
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
  const middle: number = radius + thickness / 2;
  const nose: number = EQUINE_HALTER_NOSEBAND * length;
  const straps: readonly (readonly [
    id: string,
    size: readonly [number, number, number],
    at: IAutoMovieVector3,
  ])[] = [
    ...(
      [
        ["crown", 0],
        ["noseband", nose],
      ] as const
    ).flatMap(([loop, y]) =>
      ([1, -1] as const).flatMap(
        (sign) =>
          [
            [
              `${loop}-${sign > 0 ? "ventral" : "dorsal"}`,
              [2 * middle + thickness, width, thickness],
              { x: 0, y, z: sign * middle },
            ],
            [
              `${loop}-${sign > 0 ? "left" : "right"}`,
              [thickness, width, 2 * middle],
              { x: sign * middle, y, z: 0 },
            ],
          ] as const,
      ),
    ),
    ["cheek-left", [thickness, nose, width], { x: middle, y: nose / 2, z: 0 }],
    ["cheek-right", [thickness, nose, width], { x: -middle, y: nose / 2, z: 0 }],
  ];
  return {
    id,
    name: "halter",
    dimensions,
    parts: straps.map(
      ([part, [across, height, depth]]): IAutoMovieModelElement => ({
        id: part,
        color: "#5a3a22",
        shape: { type: "box", width: across, height, depth },
      }),
    ),
    connections: straps.map(
      ([part, , offset]): IAutoMovieModelConnection => ({
        parent: { part: null, offset },
        child: { part },
      }),
    ),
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
