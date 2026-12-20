import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import type { IAutoMovieHumanHeadSectionConstraints } from "@automovie/interface";

import { humanHeadSectionConstraintsAccepted } from "./humanHeadSectionConstraintsAccepted";
import { humanHeadSectionConstraintsAdmit } from "./humanHeadSectionConstraintsAdmit";
import { humanHeadSectionConstraintsRadius } from "./humanHeadSectionConstraintsRadius";

/**
 * Lateral extent that puts a named point at its supplied half breadth. The
 * fixed forward coordinate is relative to the actual section origin.
 */
export function humanHeadSectionConstraintsLateral(
  extents: IAutoMovieHumanHeadSectionConstraints.Extents,
  shoulders: IAutoMovieHumanHeadSectionConstraints.Extents,
  forward: number,
  half: number,
): number {
  humanHeadSectionConstraintsAdmit(extents, shoulders);
  if (half <= 0 || forward <= -extents[2] || forward >= extents[0])
    throw new Error(
      "Head breadth point must lie between its original sagittal supports",
    );
  if (forward === 0) return half;
  const angle: number = Math.atan2(half, forward);
  const target: number = Math.hypot(forward, half);
  function residual(width: number): number {
    return (
      humanHeadSectionConstraintsRadius([extents[0], width, extents[2], width], shoulders, angle) -
      target
    );
  }

  // The raw rational equation supplies a candidate, not a G2 assumption.
  // Its normalized ordinate solves u+v-1=2*w*sqrt((1-u)*(1-v)).
  const u: number = Math.abs(forward) / extents[forward > 0 ? 0 : 2];
  const shoulder: number = shoulders[forward > 0 ? 0 : 1];
  const w: number = shoulder / (1 - shoulder);
  const root: number =
    u / (Math.sqrt(w * w * (1 - u) + u) + w * Math.sqrt(1 - u));
  const candidate: number = half / (1 - root * root);
  if (
    candidate !== Infinity &&
    candidate >= half &&
    humanHeadSectionConstraintsAccepted(residual(candidate), target)
  )
    return candidate;
  let lo: number = half;
  let hi: number = Math.max(extents[1], 2 * half);
  for (let i: number = 0; residual(hi) < 0 && i < 64; i++) hi *= 2;
  if (residual(lo) > 0 || residual(hi) < 0 || Math.abs(hi) === Infinity)
    throw new Error("Head breadth has no original-section bracket");
  const solved: number | null = AutoMovieGeometryIllinois.root(
    residual,
    lo,
    hi,
    Number.EPSILON * target,
    64,
  );
  if (
    solved !== null &&
    humanHeadSectionConstraintsAccepted(residual(solved), target)
  )
    return solved;
  for (let i: number = 0; i < 60; i++) {
    const middle: number = (lo + hi) / 2;
    if (residual(middle) < 0) lo = middle;
    else hi = middle;
  }
  return (lo + hi) / 2;
}
