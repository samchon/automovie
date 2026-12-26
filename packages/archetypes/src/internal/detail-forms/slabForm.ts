import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";
import { straightSpine } from "./straightSpine";

/**
 * A board, case or key cut to its outline seen along an axis, whose edge is drawn from one
 * face to the other.
 *
 * @param edge Shares of the thickness from the lower end, each with the shares of the
 *   outline that stand there along the section's two axes. The second is the first where absent.
 * @param holes Outlines of the holes through it, which keep their size.
 */
export function slabForm(
  axis: IDetailForm.Axis,
  outline: IDetailForm.Outline,
  edge: readonly (readonly [at: number, u: number, v?: number])[],
  holes: readonly IDetailForm.Outline[] = [],
): IDetailForm.Dress {
  return <D extends string>(cell: IDetailForm.ICell<D>) => {
    const { spine, across: [width, height] } = straightSpine(cell, axis);
    const ring = (points: IDetailForm.Outline, u: number, v: number) => ({
      type: "polygon" as const,
      points: points.map(([x, y]) => ({ x: scaled(0.5 * u * x, width), y: scaled(0.5 * v * y, height) })),
    });
    return Sketch.sweep<D>({
      correspondence: "parameter",
      spine,
      stations: edge.map(([at, u, v = u]) => ({
        at,
        section: ring(outline, u, v),
        ...(holes.length ? { holes: holes.map((hole) => ring(hole, 1, 1)) } : {}),
      })),
    });
  };
}
