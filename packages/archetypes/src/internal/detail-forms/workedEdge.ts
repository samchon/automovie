import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";

/**
 * The outline and the holes that a plate or a bar is cut to, with its edge worked from the
 * back to the front.
 *
 * @param unit The axis whose whole size insets and the round are shares of, or the wall that
 *   stands round its opening.
 * @param edge Shares of the depth from the back, each with how far the outline stands in there.
 * @param round Radius that its corners take. As the outline has them where absent.
 */
export function workedEdge(
  unit: IDetailForm.Axis | "wall",
  edge: readonly (readonly [at: IDetailForm.Length<never>, inset: number])[],
  round?: number,
): IDetailForm.Dress {
  return {
    type: "finish",
    // The unit of a finish is half the size.
    unit,
    bodies: [{
      form: {
        type: "edge",
        stations: edge.map(([at, inset]) => [at, scaled<never>(2, inset)] as const),
        ...(round === undefined ? {} : { round: scaled<never>(2, round) }),
      },
    }],
  };
}
