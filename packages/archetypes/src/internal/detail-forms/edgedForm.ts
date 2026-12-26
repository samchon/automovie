import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { straightSpine } from "./straightSpine";

/** What a quarter turn leaves of its radius toward either side, at every 30 degrees. */
const QUARTER: readonly (readonly [u: number, v: number])[] = [
  [0, 1], [1 - Math.sqrt(3) / 2, 0.5], [0.5, 1 - Math.sqrt(3) / 2], [1, 0],
];

/** The corners counterclockwise from the first quarter, and whether the turn runs back there. */
const CORNERS = [[1, 1, false], [-1, 1, true], [-1, -1, false], [1, -1, true]] as const;

/**
 * A rectangular block whose edges are worked by one length on every side, whatever the
 * proportions of the block, as on a tube, a pad, a mat or a sheet. It runs straight from one
 * station to the next, so that a step or a seam stays one, where `slab` draws a smooth body.
 *
 * @param axis The axis along which the edge is told.
 * @param unit The axis whose size is the one length. In a block too narrow for the corners
 *   and the inset of that length on both sides, the length is what fits.
 * @param corner Radius of the four corners seen along the axis, a share of the unit.
 * @param edge Shares of the size along the axis from its lower end, each with how far the
 *   outline stands in from the block there and a further rise, both shares of the unit.
 */
export function edgedForm(
  axis: IDetailForm.Axis,
  unit: IDetailForm.Axis,
  corner: number,
  edge: readonly (readonly [at: number, inset: number, rise?: number])[],
): IDetailForm.Dress {
  // A fiftieth of the narrow side stays flat between two corners.
  const fitting: number = 0.49 / (corner + Math.max(...edge.map(([, inset]) => inset)));
  return <D extends string>(cell: IDetailForm.ICell<D>) => {
    const { spine, across: [width, height] } = straightSpine(cell, axis);
    const own = {
      operator: "min", left: cell.size[unit], right: scaled(fitting, { operator: "min", left: width, right: height }),
    } as const;
    const side = (sign: 1 | -1, size: IDetailForm.Length<D>, inset: number) =>
      scaled(sign, difference(scaled(0.5, size), scaled(inset, own)));
    return Sketch.sweep<D>({
      correspondence: "parameter",
      spine,
      stations: edge.map(([at, inset, rise = 0]) => ({
        at: rise === 0 ? at : sum(at, quotient(scaled(rise, own), cell.size[axis])),
        section: {
          type: "polygon",
          points: CORNERS.flatMap(([right, up, back]) =>
            (back ? [...QUARTER].reverse() : QUARTER).map(([u, v]) => ({
              x: side(right, width, inset + corner * u),
              y: side(up, height, inset + corner * v),
            }))),
        },
      })),
    });
  };
}
