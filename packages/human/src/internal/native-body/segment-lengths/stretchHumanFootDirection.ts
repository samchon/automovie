import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
} from "@automovie/interface";

import { humanSegmentScalingSpread } from "../../kinematics/segment-scaling/humanSegmentScalingSpread";
import { humanSegmentLengthRatio } from "./humanSegmentLengthRatio";

/**
 * Compute the directional stretch factor `||S_foot(d)||_2` induced on a unit
 * direction `d` in the foot frame by anisotropic sole-plane length and breadth
 * scaling.
 *
 * Scientific and anatomical basis (`Source` + `Derived`):
 * - MakeHuman's foot breadth and length targets scale toes uniformly with the
 *   forefoot sole plane (linear fit within 1.4% RMS on MakeHuman's foot
 *   target), preventing inter-toe collisions when foot breadth narrows.
 * - For a unit direction `d`, decomposes into longitudinal, transverse, and
 *   normal components `(d_a, d_b, d_n)` yielding
 *   `sqrt((k_L d_a)^2 + (k_B d_b)^2 + d_n^2)`: strictly positive, exact `1`
 *   when `k_L === 1` and `k_B === 1`, and monotone in `k_L` and `k_B`.
 */
export function stretchHumanFootDirection(
  fields: Pick<
    IAutoMovieHumanF1SegmentLengths.IFields,
    "footLength" | "footBreadth"
  >,
  reference: Pick<
    IAutoMovieHumanF1SegmentLengths.IFields,
    "footLength" | "footBreadth"
  >,
  footAxes: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  direction: AutoMovieVector3Tuple,
): number {
  const kLength: number = humanSegmentLengthRatio(
    fields.footLength,
    reference.footLength,
    "footLength",
  );
  const kBreadth: number = humanSegmentLengthRatio(
    fields.footBreadth,
    reference.footBreadth,
    "footBreadth",
  );
  if (kLength === 1 && kBreadth === 1) return 1;
  return Math.hypot(
    ...humanSegmentScalingSpread(
      footAxes[0],
      footAxes[1],
      kLength,
      kBreadth,
    )(direction),
  );
}
