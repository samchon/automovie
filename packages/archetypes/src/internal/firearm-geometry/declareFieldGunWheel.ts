import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import type { IFieldGunSizes } from "./IFieldGunSizes";

/**
 * A field gun's wheel about its nave, its axis along X: a disc of the tire's
 * width, a nave standing out on both faces and the spokes on its outer face. Of an even
 * number, each pair of opposite spokes is one bar through the nave.
 *
 * @param location Source location inherited from the enclosing gun.
 * @param side `1` when its outer face looks along `+X`, `-1` along `-X`.
 */
export function declareFieldGunWheel(
  location: IAutoMovieCompilerLocation | undefined,
  side: 1 | -1,
  build: AutoMovieArchetypeCannon.IFieldGunBuild,
  sizes: IFieldGunSizes,
  color: string,
): IAutoMovieModelDeclaration {
  const { wheelDiameter: wheel } = sizes;
  const { tyre, arm, spokes, wheelMass } = build.carriage;
  const paired: boolean = spokes % 2 === 0;
  const spoke: number = build.spoke * tyre;
  const nave: number = 0.5 * tyre * build.naveLength;
  return {
    type: "model",
    location,
    id: side === 1 ? "wheel-left" : "wheel-right",
    name: "wheel",
    draw: { family: "fieldGunWheel", units: {} },
    // The nave goes through the disc, and the spokes cross in its outer half.
    fits: [
      { parts: ["disc", "nave-in", "nave-out"], depth: 0.5 * tyre },
      {
        parts: ["nave-out", ...Array.from({ length: paired ? spokes / 2 : spokes }, (_, k: number) => `spoke-${k}`)],
        depth: spoke,
      },
    ],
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
            radius: 0.5 * arm * build.nave,
            from: { part: null },
            to: { part: null, offset: { x: half.x } },
          },
        }),
      ),
      ...Array.from({ length: paired ? spokes / 2 : spokes }, (_, k: number) => {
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
            from: { ...hub, reach: { y: paired ? -0.5 * wheel : 0 } },
            to: { ...hub, reach: { y: 0.5 * wheel } },
          },
        } as const;
      }),
    ],
    physics: { mass: wheelMass, material: "composite", acoustic: "metal" },
  };
}
