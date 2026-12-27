import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import { coordinateKnots } from "./coordinateKnots";
import { curveKnots } from "./curveKnots";
import { existenceEdges } from "./existenceEdges";
import { forceBodies } from "./forceBodies";
import { leadCuts } from "./leadCuts";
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
  influences: IMeasureContext["influences"] = [],
): readonly number[] {
  const group: Set<number> = new Set(bodies);
  const joins: readonly (readonly number[])[] = motion.relations.map(forceBodies);
  const byBody = new Map<number, number[]>();
  for (const [index, joined] of joins.entries())
    for (const body of joined) {
      const list = byBody.get(body);
      if (list) list.push(index);
      else byBody.set(body, [index]);
    }
  // A set yields what is added to it while it is walked.
  const cuts: number[] = [];
  const read: Set<number> = new Set();
  for (const number of group) {
    const body: IAutoMovieStagedBody = motion.bodies[number]!;
    for (const second of coordinateKnots(motion, body, body.coordinates.keys(), interval)) cuts.push(second);
    for (const second of existenceEdges(body)) cuts.push(second);
    for (const second of partedKnots(motion, body, interval)) cuts.push(second);
    for (const placement of body.placements) {
      cuts.push(placement.interval.start, placement.interval.end);
      for (const second of curveKnots(motion.curves[placement.place]!, interval)) cuts.push(second);
      for (const second of curveKnots(motion.curves[placement.attitude]!, interval)) cuts.push(second);
      if (placement.type === "held") group.add(placement.body);
    }
    for (const index of byBody.get(number) ?? []) {
      if (read.has(index)) continue;
      const joined = joins[index]!;
      read.add(index);
      for (const other of joined) group.add(other);
      const { interval: during, lead } = motion.relations[index]!;
      cuts.push(during.start, during.end);
      if (lead >= 0)
        for (const second of leadCuts(motion.curves[lead]!, interval)) cuts.push(second);
    }
  }
  for (const { bodies: pushed, during } of influences)
    for (const body of pushed)
      if (group.has(body)) {
        cuts.push(during.start, during.end);
        break;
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
