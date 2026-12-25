import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipAxisPair } from "./IClipAxisPair";
import { solveAxisPair } from "./solveAxisPair";
import { turnAbout } from "./turnAbout";

/**
 * Up to three turns, each about an axis that the ones before it carry, whose product is
 * nearest to a wanted attitude.
 *
 * With three axes the angle between the first axis and the turned third one fixes the
 * middle angle, up to two solutions. The other two follow as a pair. Where the attitude
 * is out of reach, that angle is taken as near as it goes, and no attitude is nearer.
 *
 * @param before Radians to keep where nothing decides an angle.
 * @returns One or two solutions, in radians.
 */
export function solveAxisAngles(
  wanted: IAutoMovieQuaternion,
  axes: readonly IAutoMovieVector3[],
  before: readonly number[],
): readonly { readonly angles: readonly number[]; readonly open: readonly boolean[] }[] {
  if (axes.length === 0) return [{ angles: [], open: [] }];
  if (axes.length === 1) {
    const sine: number = V.dot(wanted, axes[0]!);
    const open: boolean = M.hypot(sine, wanted.w) < CLIP_DEGENERATE;
    return [
      {
        angles: [open ? before[0]! : 2 * M.atan2(sine, wanted.w)],
        open: [open],
      },
    ];
  }
  if (axes.length === 2) {
    const pair: IClipAxisPair = solveAxisPair(
      wanted,
      axes[0]!,
      axes[1]!,
      before[1]!,
    );
    return [{ angles: [pair.first, pair.second], open: [false, pair.open] }];
  }
  const [a, b, c] = axes as readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  const along: number = V.dot(a, b) * V.dot(b, c);
  const level: number = V.dot(a, c) - along;
  const volume: number = V.dot(a, V.cross(b, c));
  const swing: number = M.hypot(level, volume);
  const parallel: boolean = swing < CLIP_DEGENERATE;
  const middles: number[] = [];
  if (parallel) middles.push(before[1]!);
  else {
    const centre: number = M.atan2(volume, level);
    const away: number = M.acos(
      M.clamp((V.dot(a, Q.rotateVector(wanted, c)) - along) / swing, -1, 1),
    );
    middles.push(centre + away);
    if (away > 0 && away < Math.PI) middles.push(centre - away);
  }
  return middles.map((middle) => {
    const turn: IAutoMovieQuaternion = turnAbout(b, middle);
    const pair: IClipAxisPair = solveAxisPair(
      Q.multiply(wanted, Q.inverse(turn)),
      a,
      Q.rotateVector(turn, c),
      before[2]!,
    );
    return {
      angles: [pair.first, middle, pair.second],
      open: [false, parallel, pair.open],
    };
  });
}
