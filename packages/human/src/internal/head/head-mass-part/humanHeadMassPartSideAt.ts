import { AutoMovieEngineViewSection } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadMassPartSectionAt } from "./humanHeadMassPartSectionAt";

/**
 * Scalp point on the identical original level section, at a chosen X/Y.
 * A lateral line is the explicit geometric direction used for the ear's
 * p2 datum; Cho Figure 1 does not specify a world-space normal formula.
 * This evaluates the authored section, never a realized parent mesh.
 *
 * @evidence contracts/common.md#principled-implementation Solves the selected side of the common original conic section at fixed world X and Y.
 * @evidence contracts/common.md#clear-and-simple-design Shares source/fullness preparation with frontAt and returns the named scalp endpoint.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not translate a finished ear onto a skin or substitute a local normal projection for the scalp endpoint.
 * @evidence contracts/common.md#meaningful-documentation States the lateral-line convention and original-section boundary.
 * @evidence contracts/performance.md#efficient-algorithms A bounded fifty-step monotone quarter inversion follows one source preparation.
 * @evidence contracts/performance.md#reuse-equivalent-work Uses the same source section as other head attachments.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one tuple and retains no part or source globally.
 */
export function humanHeadMassPartSideAt(
  part: IAutoMovieViewPart,
  y: number,
  x: number,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  const { section, frame, extents }: ReturnType<typeof humanHeadMassPartSectionAt> = humanHeadMassPartSectionAt(
    part,
    y,
  );
  const target: number = x - frame.origin[0];
  if (target > extents[0] || target < -extents[2])
    throw new Error(
      `Ear scalp datum X ${x} is outside its original section at ${y}`,
    );
  let lo: number = target >= 0 ? 0 : Math.PI / 2;
  let hi: number = target >= 0 ? Math.PI / 2 : Math.PI;
  for (let k: number = 0; k < 50; k++) {
    const mid: number = (lo + hi) / 2;
    const phi: number = sign * mid;
    if (AutoMovieEngineViewSection.radius(section, phi)[0] * Math.cos(phi) > target)
      lo = mid;
    else hi = mid;
  }
  const phi: number = (sign * (lo + hi)) / 2;
  return [
    x,
    y,
    frame.origin[2] +
      AutoMovieEngineViewSection.radius(section, phi)[0] * Math.sin(phi),
  ];
}
