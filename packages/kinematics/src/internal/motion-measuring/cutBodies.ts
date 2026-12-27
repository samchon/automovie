import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { coordinateKnots } from "./coordinateKnots";
import { curveKnots } from "./curveKnots";
import { existenceEdges } from "./existenceEdges";
import { frameParts } from "./frameParts";
import { partedKnots } from "./partedKnots";

/**
 * The seconds inside an interval at which the forces on a body are not smooth.
 *
 * They follow from all its curves and from those of every body that a relation or a hold
 * joins to it, one behind the other, with the edges of these relations and the events of these
 * bodies.
 */
export function cutBodies(
  motion: IAutoMovieStagedMotion,
  bodies: Iterable<number>,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const group: Set<number> = new Set(bodies);
  const joins: readonly (readonly number[])[] = motion.relations.map(
    ({ a, b }) =>
      [a, b].flatMap(frameParts).flatMap(
        (part) => (part.type === "derived" || part.body < 0 ? [] : [part.body]),
      ),
  );
  // A set yields what is added to it while it is walked.
  const cuts: number[] = [];
  const read: Set<number> = new Set();
  for (const number of group) {
    const body: IAutoMovieStagedBody = motion.bodies[number]!;
    for (
      const second of
      coordinateKnots(motion, body, body.coordinates.keys(), interval)
    )
      cuts.push(second);
    for (const second of existenceEdges(body)) cuts.push(second);
    for (const second of partedKnots(motion, body, interval)) cuts.push(second);
    for (const placement of body.placements) {
      cuts.push(placement.interval.start, placement.interval.end);
      for (
        const second of
        curveKnots(motion.curves[placement.place]!, interval)
      )
        cuts.push(second);
      for (
        const second of
        curveKnots(motion.curves[placement.attitude]!, interval)
      )
        cuts.push(second);
      if (placement.type === "held") group.add(placement.body);
    }
    for (const [index, joined] of joins.entries()) {
      if (read.has(index) || !joined.includes(number)) continue;
      read.add(index);
      for (const other of joined) group.add(other);
      const { interval: during } = motion.relations[index]!;
      cuts.push(during.start, during.end);
    }
  }
  for (const { bodies: struck, kind, second } of motion.events)
    if (
      (kind === "impact" ||
      kind === "change") &&
      struck.some((body) => group.has(body))
    )
      cuts.push(second);
  return cuts;
}
