import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { readsMass } from "../least-work/readsMass";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { linkChain } from "../motion-measuring/linkChain";
import { groupPieces } from "../piece-joining/groupPieces";
import { bendsOf } from "./bendsOf";
import { bodiesRead } from "./bodiesRead";
import { holderLink } from "./holderLink";
import { lateBends } from "./lateBends";

/**
 * The cuts read by these frames. A fixed frame reads only the joints on the way to its link
 * and the links that carry them. Each delay shifts the cuts of its own source. A rule that
 * reads a whole body keeps its full partition, including the moments of changes of load.
 */
export function frameBends(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  interval: IAutoMovieMotionInterval,
  anchors: readonly number[],
  loose: readonly number[] = [],
): readonly number[] {
  const cuts: Set<number> = new Set(anchors);
  const groups = groupPieces(pieces);
  const seen: Set<string> = new Set();
  for (const frame of frames) visit(frame, 0);
  return [...cuts];

  function visit(frame: IAutoMovieResolvedFrame, delay: number): void {
    if (frame.type === "fixed") {
      forLink(frame.body, frame.link, delay);
      return;
    }
    if (frame.type === "derived" && frame.bodies.length === 0 &&
      frame.rule.type !== "mass" && frame.rule.type !== "held" && frame.rule.type !== "base") {
      const wait: number = delay +
        (frame.rule.type === "delayed" ? frame.rule.seconds : 0);
      for (const source of frame.of) visit(source, wait);
      return;
    }
    const all = bendsOf(staging, groups, bodiesRead(staging, frame));
    const moments = readsMass(frame) || frame.type === "derived" ? seconds : [];
    for (const cut of lateBends([...all, ...moments, ...loose], [frame]))
      cuts.add(cut + delay);
  }

  function forLink(body: number, link: number, delay: number): void {
    if (body < 0) return;
    const key = `${body}/${link}/${delay}`;
    if (seen.has(key)) return;
    seen.add(key);
    const { rig, from, to } = staging.bodies[body]!;
    cuts.add(seconds[from]! + delay);
    cuts.add(seconds[to]! + delay);
    const path = linkChain(rig, link);
    const add = (curve: IAutoMovieStagedCurve | null): void => {
      if (curve === null) return;
      const knots = curve.repeats === undefined
        ? curve.times
        : listCurveKnots(curve, interval.start - delay, interval.end - delay);
      for (const time of knots) cuts.add(time + delay);
    };
    for (const piece of groups.get(body) ?? []) {
      cuts.add(piece.interval.start + delay);
      cuts.add(piece.interval.end + delay);
      add(piece.place);
      add(piece.attitude);
      for (const one of path) {
        const { first, count } = rig.links[one]!;
        for (let at = first; at < first + count; ++at)
          add(piece.coordinates[at]!);
      }
      for (const part of piece.parted ?? []) if (path.includes(part.link)) {
        add(part.place);
        add(part.attitude);
      }
      if (piece.holder === -1) continue;
      const owner = holderLink(staging, body, piece.holder);
      if (owner !== null) forLink(owner.body, owner.link, delay);
    }
  }
}
