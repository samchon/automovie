import type { IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64, hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { addScaled, cross, dot, length, normalize, subtract } from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";

/**
 * How far arcs that follow each other on one round body lie from the shortest way over it between
 * their outer ends, metres.
 *
 * All arcs are read together. A short arc between two long ones can turn the line by an angle of
 * which neither of its own corners shows more than its length.
 *
 * On a cylinder the shortest way is the straight line on the unrolled side, and a corner is
 * farthest from it. On a sphere it is the great circle through both ends. An arc is farthest from
 * its plane at an end, or where the arc runs parallel to it in between. Ends on one line with the
 * centre share many great circles, of which the one along the first arc counts.
 *
 * @param arcs Arcs on one body, in the order and direction of the line.
 */
export function cornerMiss(arcs: readonly ILineContact[]): number {
  if (arcs.length < 2) return 0;
  const { body } = arcs[0]!;
  return body.axis ? unrolled(arcs, body.axis) : aroundBall(arcs, body.at);
}

function unrolled(arcs: readonly ILineContact[], axis: IAutoMovieVector3): number {
  const corners: (readonly [run: number, rise: number])[] = [];
  let run: number = 0;
  let rise: number = 0;
  for (const arc of arcs) {
    const way: IAutoMovieVector3 = arc.tangent(0);
    const climb: number = dot(way, axis);
    run += arc.length * length(addScaled(way, axis, -climb));
    rise += arc.length * climb;
    corners.push([run, rise]);
  }
  const whole: number = hypotBinary64(run, rise);
  let most: number = 0;
  if (whole > 0)
    for (const [x, y] of corners) most = Math.max(most, Math.abs(x * rise - y * run) / whole);
  return most;
}

function aroundBall(arcs: readonly ILineContact[], center: IAutoMovieVector3): number {
  const first: ILineContact = arcs[0]!;
  const { radius } = first;
  const from: IAutoMovieVector3 = subtract(first.from, center);
  const to: IAutoMovieVector3 = subtract(arcs.at(-1)!.to, center);
  const across: IAutoMovieVector3 = cross(from, to);
  const plane: IAutoMovieVector3 = normalize(
    length(across) > weldDistance(length(from) * length(to)) ? across : cross(from, first.tangent(0)),
  );
  // The first end lies in the plane, so distances from there keep the digits of a small one.
  const off = (place: IAutoMovieVector3): number =>
    Math.abs(dot(plane, subtract(place, first.from))) / radius;
  let sine: number = 0;
  for (const arc of arcs) {
    const start: number = off(arc.from);
    const leaves: number = dot(plane, arc.tangent(0));
    const parallel: boolean = arc.turn >= Math.PI || leaves * dot(plane, arc.tangent(1)) < 0;
    sine = Math.max(sine, start, parallel ? hypotBinary64(start, leaves) : off(arc.to));
  }
  return radius * asinBinary64(Math.min(1, sine));
}
