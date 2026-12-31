import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64, sinBinary64 } from "../binary64/binary64Operations";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { addScaled, cross, dot, length, normalize, subtract } from "../vectors/vector3";
import { roundSegments } from "./roundSegments";

/**
 * Replace each corner by a circular arc tangent to both incident segments.
 * A turn through A consumes r tan(A/2) on each side. Check both trims of
 * every segment before sampling any arc, including the closing segment.
 */
export function roundPathCorners(
  points: readonly IAutoMovieVector3[],
  radius: number,
  closed: boolean,
): IAutoMovieVector3[] {
  if (radius <= 0 || points.length < (closed ? 3 : 2))
    throw new RangeError("A rounded path needs a positive bend radius and distinct endpoints.");
  const count: number = points.length;
  const edges = Array.from({ length: closed ? count : count - 1 }, (_, i) => {
    const delta = subtract(points[(i + 1) % count]!, points[i]!);
    const span: number = length(delta);
    // A difference of opposite coordinates can exceed binary64.
    if (span === 0 || span === Infinity)
      throw new RangeError("A rounded path needs a representable length between each pair of points.");
    return { span, direction: normalize(delta) };
  });
  const turns = points.map((point, i) => {
    if (!closed && (i === 0 || i === count - 1)) return undefined;
    const incoming = edges[(i + count - 1) % count]!.direction;
    const outgoing = edges[i]!.direction;
    const axis = cross(incoming, outgoing);
    const sine: number = length(axis);
    const cosine: number = dot(incoming, outgoing);
    if (sine === 0) {
      if (cosine < 0) throw new RangeError("A circular bend cannot reverse a path.");
      return undefined;
    }
    const trim: number = radius * (cosine >= 0 ? sine / (1 + cosine) : (1 - cosine) / sine);
    // The tangent of a near half turn can overflow, or a short trim underflow.
    if (trim === Infinity || trim === 0)
      throw new RangeError("The tangent length of a path bend is not representable.");
    return {
      trim,
      start: addScaled(point, incoming, -trim),
      end: addScaled(point, outgoing, trim),
      incoming,
      inward: cross(normalize(axis), incoming),
      angle: atan2Binary64(sine, cosine),
    };
  });
  const joined = edges.map(({ span }, i) => {
    const left: number = turns[i]?.trim ?? 0;
    const right: number = turns[(i + 1) % count]?.trim ?? 0;
    const sign = binary64SumProductsSign([[span], [-left], [-right]]);
    if (sign === undefined || sign < 0)
      throw new RangeError(`The bends do not fit on path segment ${i}.`);
    return sign === 0;
  });
  const result: IAutoMovieVector3[] = [];
  for (const [i, turn] of turns.entries()) {
    if (!turn) {
      result.push(points[i]!);
      continue;
    }
    const { start, end, incoming, inward, angle } = turn;
    const intervals: number = roundSegments(radius, angle * (180 / Math.PI));
    // Station zero stays at the first incoming tangent even when the
    // closing span is consumed exactly. Emit that point only at the start.
    if (i === 0 || !joined[i - 1]) result.push(start);
    for (let j: number = 1; j < intervals; ++j) {
      const at: number = angle * (j / intervals);
      const half: number = sinBinary64(at / 2);
      result.push(addScaled(addScaled(start, incoming, radius * sinBinary64(at)),
        inward, radius * (2 * half * half)));
    }
    if (!joined[i] || turns[i + 1]) result.push(end);
  }
  return result;
}
