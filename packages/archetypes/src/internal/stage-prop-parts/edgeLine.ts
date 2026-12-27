import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

/**
 * A sharp straight edge along the `+X` of its site, about its middle.
 *
 * @param length Its length, metres.
 */
export function edgeLine(length: IObjectPart.Measure): IObjectPart.ISite["surface"] {
  return {
    type: "line",
    points: [-0.5, 0.5].map((share) => ({ x: MEASURE.times(share, length), y: 0, z: 0 })),
    closed: false,
    radius: 0,
  };
}
