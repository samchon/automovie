import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

import { humanCaliperRatios } from "./humanCaliperRatios";

/**
 * Pair the wrist and palm calipers on the same material path. The full
 * generator protects those same anchors when adding local relief.
 */
export function humanHandScaleSites(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  zero: IAutoMovieHumanF1NativeLaw.IFields,
  wrist: number,
  palm: number,
): readonly (readonly [number, AutoMovieVector2Tuple])[] {
  return [
    [wrist, humanCaliperRatios(fields.arm.wrist, zero.arm.wrist)],
    [palm, humanCaliperRatios(fields.extremities.hand, zero.extremities.hand)],
  ];
}
