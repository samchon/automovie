import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";

/**
 * A rectangular block whose edges are worked by one length on every side, whatever the
 * proportions of the block, as on a tube, a pad, a mat or a sheet. It runs straight from one
 * station to the next, so that a step or a seam stays one, where `slab` draws a smooth body.
 *
 * @param axis The axis along which the edge is told.
 * @param unit The side that sets the length, or the shortest side of the body.
 * @param corner Radius of the four corners seen along the axis, a share of the unit. In a
 *   block too narrow for it, the radius is what fits.
 * @param edge Shares of the size along the axis from its lower end, each with how far the
 *   outline stands in from the block there and a further rise, both shares of the unit.
 */
export function edgedForm(
  axis: IDetailForm.Axis,
  unit: IDetailForm.Axis | "shortest",
  corner: number,
  edge: readonly (readonly [at: IDetailForm.Length<never>, inset: number, rise?: number])[],
): IDetailForm.Dress {
  return {
    type: "finish",
    // The unit of a finish is half the size.
    unit,
    bodies: [{
      form: {
        type: "drawn",
        axis,
        stations: edge.map(([at, inset, rise = 0]) => {
          const half = inset === 0 ? 1 : [1, scaled<never>(-2, inset)] as const;
          return {
            at: rise === 0 ? at : [at, scaled<never>(2, rise)] as const,
            section: { type: "rectangle", half: [half, half], round: scaled<never>(2, corner) },
          };
        }),
      },
    }],
  };
}
