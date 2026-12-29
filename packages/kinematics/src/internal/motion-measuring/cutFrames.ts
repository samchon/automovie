import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { coordinateKnots } from "./coordinateKnots";
import { curveKnots } from "./curveKnots";
import { existenceEdges } from "./existenceEdges";
import { frameParts } from "./frameParts";
import { linkChain } from "./linkChain";
import { partedKnots } from "./partedKnots";

/**
 * The seconds inside an interval at which one frame as seen from another is not smooth.
 *
 * They are the knots of the curves above both frames, the edges of placements and of
 * existence, and the impacts and changes of the bodies on the way. What moves both frames
 * together cuts nothing where both are fixed to one body.
 *
 * For a frame that reads a mass, a loose part or a surface the knots of all bodies count,
 * because it names no single chain. A cut too many costs a reading and changes no answer.
 */
export function cutFrames(
  motion: IAutoMovieStagedMotion,
  from: IAutoMovieResolvedFrame,
  to: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const cuts: number[] = [];
  const read: Set<number> = new Set();
  const visited: Set<string> = new Set();
  const knots = (
    body: IAutoMovieStagedBody,
    links: readonly number[],
  ): void => {
    const coordinates: readonly number[] = links.flatMap((link) => {
      const { first, count } = body.rig.links[link]!;
      return Array.from({ length: count }, (_, index) => first + index);
    });
    for (const second of coordinateKnots(motion, body, coordinates, interval))
      cuts.push(second);
    for (const second of existenceEdges(body)) cuts.push(second);
    for (const second of partedKnots(motion, body, interval)) cuts.push(second);
  };
  const follow = (
    number: number,
    link: number,
    chain?: readonly number[],
  ): void => {
    const key: string = `${number}:${link}`;
    if (visited.has(key)) return;
    visited.add(key);
    const body: IAutoMovieStagedBody = motion.bodies[number]!;
    read.add(number);
    knots(body, chain ?? linkChain(body.rig, link));
    for (const placement of body.placements) {
      const { start, end } = placement.interval;
      if (end < interval.start || start > interval.end) continue;
      cuts.push(start, end);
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
      if (placement.type === "held") follow(placement.body, placement.link);
    }
  };
  const isFixed = (
    frame: IAutoMovieResolvedFrame,
  ): frame is IAutoMovieResolvedFrameFixed => frame.type ===
    "fixed";

  if (isFixed(from) && isFixed(to) && from.body === to.body && from.body >= 0) {
    const body: IAutoMovieStagedBody = motion.bodies[from.body]!;
    const [a, b] = [
      linkChain(body.rig, from.link),
      linkChain(body.rig, to.link),
    ];
    read.add(from.body);
    const branches: readonly number[] = [
      ...a.filter((link) => !b.includes(link)),
      ...b.filter((link) => !a.includes(link)),
    ];
    // Once a branch has its own world curve, their old carrier still moves the other one.
    const overlapsPart = (
      part: NonNullable<IAutoMovieStagedBody["parted"]>[number],
    ): boolean =>
      branches.includes(part.link) &&
      (interval.start < interval.end
        ? part.interval.start < interval.end && part.interval.end > interval.start
        : part.interval.start <= interval.end && part.interval.end >= interval.start);
    if (body.parted?.some(overlapsPart)) {
      follow(from.body, from.link, [...new Set([...a, ...b])]);
    } else knots(body, branches);
  } else
    for (const part of [...frameParts(from), ...frameParts(to)]) {
      if (isFixed(part)) {
        if (part.body >= 0) follow(part.body, part.link);
      } else if (
        part.type === "loose" ||
        part.rule.type === "mass" ||
        part.rule.type === "projected"
      )
        for (const [number, body] of motion.bodies.entries()) {
          for (const link of body.rig.links.keys())
            if (
            body.rig.links[link]!.last ===
            link
          )
            follow(number, link);
          for (const { interval: stored, step } of body.loose) {
            const first: number = Math.max(
              0,
              Math.ceil((interval.start - stored.start) / step),
            );
            for (
              let index: number = first;
              stored.start + index * step < Math.min(interval.end, stored.end);
              ++index
            )
              cuts.push(stored.start + index * step);
            cuts.push(stored.start, stored.end);
          }
        }
    }
  for (const { kind, second, bodies } of motion.events)
    if (
      (kind === "impact" ||
      kind === "change") &&
      bodies.some((body) => read.has(body))
    )
      cuts.push(second);
  for (const relation of motion.relations)
    if (
      [...frameParts(relation.a), ...frameParts(relation.b)].some((part) => part.type === "fixed" && read.has(part.body))
    )
      if (
        [...frameParts(from), ...frameParts(to)].some((part) => part.type === "derived" && part.rule.type === "mass")
      )
        cuts.push(relation.interval.start, relation.interval.end);
  return cuts;
}
