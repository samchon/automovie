import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * A strap closed round an oval wrist whose axis runs along `X`, standing on its lowest point.
 *
 * The low form is a closed elliptic flat path. The high one is a smooth superellipse sweep.
 *
 * @param strap Half the wrist's height and half its width along `Z`, and the strap's own width
 *   and thickness, metres.
 */
export function strapRing(
  strap: {
    readonly deep: Measure;
    readonly wide: Measure;
    readonly width: Measure;
    readonly thickness: Measure;
  },
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
): Record<string, IObjectPart.IPiece> {
  const { deep, wide, width, thickness } = strap;
  const centre: Measure = plus(deep, thickness);
  const ring = (thick: Measure) =>
    ({
      type: "superellipse",
      right: plus(wide, thick),
      left: plus(wide, thick),
      up: plus(deep, thick),
      down: plus(deep, thick),
      exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
    }) as const;
  return {
    strap: {
      ...more,
      at: [0, centre, 0],
      turn: OBJECT_TURNS.X_TO_POS_Z,
      shape: {
        type: "path",
        section: { width, thickness, across: { x: 0, y: 0, z: 1 } },
        points: [
          {
            center: { x: 0, y: 0 },
            radii: {
              x: plus(wide, times(0.5, thickness)),
              y: plus(deep, times(0.5, thickness)),
            },
            from: 0,
            to: 360,
          },
        ],
        closed: true,
      },
      drawing: AutoMovieArchetypeSketch.sweep<string>({
        correspondence: "parameter",
        spine: {
          points: [
            { x: 0, y: 0, z: times(-0.5, width) },
            { x: 0, y: 0, z: times(0.5, width) },
          ],
          normal: { x: 1, y: 0, z: 0 },
        },
        stations: [{ at: 0, section: ring(thickness), holes: [ring(0)] }],
      }),
    },
  };
}
