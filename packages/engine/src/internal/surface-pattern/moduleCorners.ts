import type {
  IAutoMoviePatternCandidate,
  IAutoMoviePatternPoint,
} from "@automovie/interface";

import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";

/*
 * A module rectangle's four corners, counter-clockwise, turned in place.
 */
export function moduleCorners(
  candidate: IAutoMoviePatternCandidate,
): IAutoMoviePatternPoint[] {
  const angle: number =
    candidate.rotationDeg * DEG2RAD;
  const cosine: number = Math.cos(angle);
  const sine: number = Math.sin(angle);
  const halfU: number = candidate.size.u / 2;
  const halfV: number = candidate.size.v / 2;
  return [
    { u: -halfU, v: -halfV },
    { u: halfU, v: -halfV },
    { u: halfU, v: halfV },
    { u: -halfU, v: halfV },
  ].map(
    (corner: IAutoMoviePatternPoint): IAutoMoviePatternPoint => ({
      u: candidate.center.u + corner.u * cosine - corner.v * sine,
      v: candidate.center.v + corner.u * sine + corner.v * cosine,
    }),
  );
}
