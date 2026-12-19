import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { combine } from "../model-laws/combine";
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
  const spoke: number = combine([FIELD_GUN_ESTIMATES.spoke, tyre]);
  const nave: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { tyre: 1, nave: 1 } }] },
    { tyre, nave: FIELD_GUN_ESTIMATES.naveLength },
  );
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
          radius: combine([0.5, wheel]),
          from: { part: null, offset: { x: combine([-0.5, tyre]) } },
          to: { part: null, offset: { x: combine([0.5, tyre]) } },
        },
      },
      ...(
        [
          { id: "nave-in", x: combine([-side, nave]) },
          { id: "nave-out", x: combine([side, nave]) },
        ] as const
      ).map(
        (half): IAutoMovieModelElement => ({
          id: half.id,
          color,
          shape: {
            type: "strut",
            radius: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 0.5, powers: { arm: 1, nave: 1 } }] },
              { arm, nave: FIELD_GUN_ESTIMATES.nave },
            ),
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
          offset: { x: combine([side, spoke]) },
          turn: {
            x: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 360, powers: { k: 1, spokes: -1 } }] },
              { k, spokes },
            ),
          },
        } as const;
        return {
          id: `spoke-${k}`,
          color,
          shape: {
            type: "strut",
            radius: spoke,
            from: { ...hub, reach: { y: combine([-0.5, wheel]) } },
            to: { ...hub, reach: { y: combine([0.5, wheel]) } },
          },
        } as const;
      }),
    ],
    physics: { mass: wheelMass, material: "composite", acoustic: "metal" },
  };
}
