import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_CARRIAGE } from "./FIELD_GUN_CARRIAGE";

/**
 * Wheel No. 1 about its nave, its axis along X: a disc of the tire's width, a
 * nave standing out on both faces and the spokes on its outer face, each pair
 * of opposite spokes one bar through the nave.
 *
 * @param location Source location inherited from the enclosing gun.
 * @param side `1` when its outer face looks along `+X`, `-1` along `-X`.
 */
export function declareFieldGunWheel(
  location: IAutoMovieCompilerLocation | undefined,
  side: 1 | -1,
  shares: AutoMovieArchetypeCannon.IFieldGunBuild,
): IAutoMovieModelDeclaration {
  const { wheel, tyre, arm, spokes, wheelMass } = FIELD_GUN_CARRIAGE;
  const spoke: number = shares.spoke * tyre;
  const nave: number = 0.5 * tyre * shares.naveLength;
  const color: string = shares.woodColor;
  return {
    type: "model",
    location,
    id: side === 1 ? "wheel-left" : "wheel-right",
    name: "wheel",
    draw: { family: "fieldGunWheel", units: {} },
    parts: [
      {
        id: "disc",
        color,
        shape: {
          type: "strut",
          radius: 0.5 * wheel,
          from: { part: null, offset: { x: -0.5 * tyre } },
          to: { part: null, offset: { x: 0.5 * tyre } },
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
            radius: 0.5 * arm * shares.nave,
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
            from: { ...hub, reach: { y: -0.5 * wheel } },
            to: { ...hub, reach: { y: 0.5 * wheel } },
          },
        } as const;
      }),
    ],
    physics: { mass: wheelMass, material: "composite", acoustic: "metal" },
  };
}
