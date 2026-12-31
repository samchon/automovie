import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
    const sine: number = AutoMovieGeometryVector3.dot(wanted, axes[0]!);
    const open: boolean = AutoMovieGeometryMath.hypot(sine, wanted.w) < CLIP_DEGENERATE;
    return [
      {
        angles: [open ? before[0]! : 2 * AutoMovieGeometryMath.atan2(sine, wanted.w)],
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
  const along: number = AutoMovieGeometryVector3.dot(a, b) * AutoMovieGeometryVector3.dot(b, c);
  const level: number = AutoMovieGeometryVector3.dot(a, c) - along;
  const volume: number = AutoMovieGeometryVector3.dot(a, AutoMovieGeometryVector3.cross(b, c));
  const swing: number = AutoMovieGeometryMath.hypot(level, volume);
  const parallel: boolean = swing < CLIP_DEGENERATE;
  const middles: number[] = [];
  if (parallel) middles.push(before[1]!);
  else {
    const centre: number = AutoMovieGeometryMath.atan2(volume, level);
    const away: number = AutoMovieGeometryMath.acos(
      AutoMovieGeometryMath.clamp((AutoMovieGeometryVector3.dot(a, AutoMovieGeometryQuaternion.rotateVector(wanted, c)) - along) / swing, -1, 1),
    );
    middles.push(centre + away);
    if (away > 0 && away < Math.PI) middles.push(centre - away);
  }
  return middles.map((middle) => {
    const turn: IAutoMovieQuaternion = turnAbout(b, middle);
    const pair: IClipAxisPair = solveAxisPair(
      AutoMovieGeometryQuaternion.multiply(wanted, AutoMovieGeometryQuaternion.inverse(turn)),
      a,
      AutoMovieGeometryQuaternion.rotateVector(turn, c),
      before[2]!,
    );
    return {
      angles: [pair.first, middle, pair.second],
      open: [false, parallel, pair.open],
    };
  });
}
