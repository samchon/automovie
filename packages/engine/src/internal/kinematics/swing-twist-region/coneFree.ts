import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { clamp } from "../../scalar-arithmetic/scalarArithmetic/clamp";

/**
 * Whether the swing cone removes no direction flexion and abduction reach.
 *
 * True when the greatest combined swing over the box,
 * `2 acos(cos(f / 2) cos(a / 2))`, lies within the cone, or there is no cone.
 */
export function coneFree(constraint: IAutoMovieJointConstraint): boolean {
  if (typeof constraint.swingDeg !== "number") return true;
  const flexion: IAutoMovieAngleRange | null = constraint.flexion;
  const abduction: IAutoMovieAngleRange | null = constraint.abduction;
  if (flexion === null || abduction === null) return false;
  function cosines(range: IAutoMovieAngleRange): [number, number] {
    let least: number = Math.min(
      Math.cos(range.min / 2 / RAD2DEG),
      Math.cos(range.max / 2 / RAD2DEG),
    );
    let most: number = Math.max(
      Math.cos(range.min / 2 / RAD2DEG),
      Math.cos(range.max / 2 / RAD2DEG),
    );

    // A half angle passing a whole number of half turns reaches 1 or -1: an
    // even turn gives 1 and an odd one -1. Only the first two turns the
    // range holds can change either, since they already hold both parities;
    // reading the rest would walk a range of any width one turn at a time.
    const turn: number = Math.ceil(range.min / 360);
    for (const held of [turn, turn + 1])
      if (held * 360 <= range.max) {
        if (held % 2 === 0) most = 1;
        else least = -1;
      }
    return [least, most];
  }
  const [fLow, fHigh]: [number, number] = cosines(flexion);
  const [aLow, aHigh]: [number, number] = cosines(abduction);
  const product: number = Math.min(
    fLow * aLow,
    fLow * aHigh,
    fHigh * aLow,
    fHigh * aHigh,
  );
  return (
    (Math.acos(clamp(product, -1, 1)) * 360) /
      Math.PI <=
    constraint.swingDeg
  );
}
