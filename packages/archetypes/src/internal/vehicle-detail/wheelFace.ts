import { quotient } from "../authored-measures/quotient";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/**
 * The face of a cast wheel across local X, as wide as its cell is high: a hub and a rim with
 * equal spokes between their openings. A design choice.
 */
export function wheelFace(spokes: number): IDetailForm.Dress {
  const spoke = (width: number) =>
    ({ type: "rectangle", half: [0.96, [0, quotient<never>(width, spokes)]] }) as const;
  return {
    type: "finish",
    unit: "y",
    bodies: [
      { form: {
        type: "turned", axis: "x",
        meridian: [[0.88, 0], [0.98, 0], [1, 0.3], [1, 0.7], [0.98, 1], [0.88, 1], [0.88, 0]],
      } },
      { form: { type: "turned", axis: "x", meridian: [[0.32, 0], [0.34, 0.3], [0.34, 0.7], [0.32, 1]] } },
      {
        // From within the hub to within the rim.
        form: { type: "drawn", axis: "z", stations: [{ at: 0.65, section: spoke(0.64) }, { at: 0.96, section: spoke(0.77) }] },
        repeat: { type: "round", axis: "x", count: spokes },
      },
    ],
  };
}
