import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_CARRIAGE } from "./FIELD_GUN_CARRIAGE";
import { FIELD_GUN_ESTIMATES } from "./FIELD_GUN_ESTIMATES";

/**
 * Wheel No. 1 about its nave, its axis along X: a disc of the tire's width, a
 * nave standing out on both faces and the spokes on its outer face, each pair
 * of opposite spokes one bar through the nave.
 *
 * @param side `1` when its outer face looks along `+X`, `-1` along `-X`.
 */
export function declareFieldGunWheel(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
  side: 1 | -1,
): IAutoMovieModelDeclaration {
  const { wheel, tyre, arm, spokes, wheelMass } = FIELD_GUN_CARRIAGE;
  const spoke: number = tyre * FIELD_GUN_ESTIMATES.spoke;
  const nave: number = (tyre * FIELD_GUN_ESTIMATES.naveLength) / 2;
  const color: string = "#6b5a3e";
  return {
    name: "wheel",
    dimensions,
    parts: [
      {
        id: "disc",
        color,
        shape: {
          type: "strut",
          radius: wheel / 2,
          from: { part: null, offset: { x: -tyre / 2 } },
          to: { part: null, offset: { x: tyre / 2 } },
        },
      },
      ...(
        [
          { id: "nave-in", x: -side * nave },
          { id: "nave-out", x: side * nave },
        ] as const
      ).map(
        (half): IAutoMovieModelElement => ({
          id: half.id,
          color,
          shape: {
            type: "strut",
            radius: (arm / 2) * FIELD_GUN_ESTIMATES.nave,
            from: { part: null },
            to: { part: null, offset: { x: half.x } },
          },
        }),
      ),
      ...Array.from({ length: spokes / 2 }, (_, k: number) => {
        // On the disc's outer face, one spoke radius out.
        const hub = {
          part: "disc",
          align: { y: side > 0 ? "max" : "min" },
          axes: "model",
          offset: { x: side * spoke },
          turn: { x: (360 * k) / spokes },
        } as const;
        return {
          id: `spoke-${k}`,
          color,
          shape: {
            type: "strut",
            radius: spoke,
            from: { ...hub, reach: { y: -wheel / 2 } },
            to: { ...hub, reach: { y: wheel / 2 } },
          },
        } as const;
      }),
    ],
    physics: { mass: wheelMass, material: "composite", acoustic: "metal" },
  };
}
