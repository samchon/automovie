import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";

/**
 * A skin datum on a scaled wall: its in-plane offset from the path point at its own station scaled by the ratio there. A ratio of
 * exactly one returns the point itself.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The wall's section is an affine map about its path point by `[a, b]` along `u` and `v`; a point of the section's plane moves with that map, its along-path offset kept.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One station, one frame, one ratio, one affine map.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Reads the ratio at the datum's own station, never a neighbouring datum's; nonpositive ratios are refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one point.
 */
export function humanSkinDatumSkin(point: AutoMovieVector3Tuple, wall: AutoMovieHumanSkinDatum.IWall): AutoMovieVector3Tuple {
  const station: number = wall.station(point);
  const [a, b]: readonly [number, number] = wall.ratio(station);
  if (a <= 0 || b <= 0) throw new Error("skin datum ratios must be positive");
  if (a === 1 && b === 1) return point;
  const frame: AutoMovieHumanSkinDatum.IFrame = wall.at(station);
  const q: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(point, [
    frame.origin[0]!,
    frame.origin[1]!,
    frame.origin[2]!,
  ]);
  const u: AutoMovieVector3Tuple = [frame.u[0]!, frame.u[1]!, frame.u[2]!];
  const v: AutoMovieVector3Tuple = [frame.v[0]!, frame.v[1]!, frame.v[2]!];
  return AutoMovieCoreSolidVector.add(
    point,
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(
        u,
        (a - 1) * AutoMovieCoreSolidVector.dot(q, u),
      ),
      AutoMovieCoreSolidVector.scale(
        v,
        (b - 1) * AutoMovieCoreSolidVector.dot(q, v),
      ),
    ),
  );
}
