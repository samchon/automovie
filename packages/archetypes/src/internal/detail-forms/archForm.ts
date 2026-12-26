import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { IDetailForm } from "./IDetailForm";

/**
 * A band along an elliptic arc in local X and Y, as a cuff, a headband or a shackle.
 *
 * @param arc Its half axes and the angles in degrees between which it runs.
 * @param rows Shares of the way along it, each with the half sizes of the band there: `out`
 *   from the arc's middle and `wide` along local Z.
 * @param power Two is a round band, and a greater one comes nearer to a flat one.
 */
export function archForm<D extends string>(
  arc: Readonly<{
    radii: Readonly<Record<"x" | "y", IDetailForm.Length<D>>>;
    from: number;
    to: number;
  }>,
  rows: readonly Readonly<{
    at: number;
    out: IDetailForm.Length<D>;
    wide: IDetailForm.Length<D>;
  }>[],
  power: number = 2,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  const { radii, from, to } = arc;
  const steps: number = Math.ceil(Math.abs(to - from) / 7.5);
  const place = (angle: number) => ({
    x: { operator: "*", left: { function: "cos", of: angle }, right: radii.x } as const,
    y: { operator: "*", left: { function: "sin", of: angle }, right: radii.y } as const,
    z: 0,
  });
  return Sketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: Array.from({ length: steps + 1 }, (_, step) =>
        place(from + ((to - from) * step) / steps)),
      normal: { x: 0, y: 0, z: 1 },
    },
    stations: rows.map(({ at, out, wide }) => ({
      at,
      section: {
        type: "superellipse",
        right: wide,
        left: wide,
        up: out,
        down: out,
        exponents: { upperRight: power, upperLeft: power, lowerLeft: power, lowerRight: power },
      },
    })),
  });
}
