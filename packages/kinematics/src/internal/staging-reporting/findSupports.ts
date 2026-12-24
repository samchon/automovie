import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { anchorFrame } from "../motion-measuring/anchorFrame";
import { frameParts } from "../motion-measuring/frameParts";
import { linkFrame } from "./linkFrame";
import { movesLink } from "./movesLink";

/**
 * Find what bears a link while its ends are held, from one change of these relations to the
 * next.
 *
 * It is the link on the other side of a relation that holds a site of one of the ends. What
 * stands still is one with the world. Where several moving links bear it, their middle counts.
 * Without any it is seen from the world.
 */
export function findSupports(
  motion: IAutoMovieStagedMotion,
  number: number,
  { ends }: IAutoMovieResolvedRig.ICarrier,
  interval: IAutoMovieMotionInterval,
): readonly ISupport[] {
  const { rig } = motion.bodies[number]!;
  const sites: ReadonlySet<number> = new Set(
    Array.from(ends, (end) => rig.ends[end]!.site),
  );
  const isOwn = (frame: IAutoMovieResolvedFrame): boolean =>
    frameParts(frame).some(
      (part) => part.type !== "derived" && part.body === number && sites.has(part.site),
    );
  const bearing = motion.relations.flatMap(({ interval: during, a, b }) => [
    ...(isOwn(a) ? [{ during, other: b }] : []),
    ...(isOwn(b) ? [{ during, other: a }] : []),
  ]);
  const inside: readonly number[] = bearing.flatMap((
    { during: { start, end } },
  ) => [start, end]).filter(
    (one) => one > interval.start && one < interval.end,
  );
  const cuts: readonly number[] = [
    interval.start,
    ...[...new Set(inside)].sort((a, b) => a - b),
    interval.end,
  ];
  return cuts.slice(1).map((end, index) => {
    const start: number = cuts[index]!;
    const middle: number = start + (end - start) / 2;
    const links: Map<string, IAutoMovieResolvedFrameFixed> = new Map();
    for (const { during, other } of bearing) {
      if (!(during.start <= middle && middle <= during.end)) continue;
      const anchor: IAutoMovieResolvedFrameFixed | null = anchorFrame(other);
      for (const part of anchor ? [anchor] : frameParts(other))
        if (
          part.type === "fixed" && part.body !== number && movesLink(motion, part.body, part.link)
        )
          links.set(`${part.body}.${part.link}`, linkFrame(part.body, part.link));
    }
    return { interval: { start, end }, frame: middleOf([...links.values()]) };
  });
}

/** What bears a link during a part of a time. */
interface ISupport {
  readonly interval: IAutoMovieMotionInterval;

  /** The frame from which the link is seen. */
  readonly frame: IAutoMovieResolvedFrame;
}

function middleOf(
  frames: readonly IAutoMovieResolvedFrameFixed[],
): IAutoMovieResolvedFrame {
  if (frames.length === 0) return linkFrame(-1, -1);
  if (frames.length === 1) return frames[0]!;
  return {
    type: "derived",
    rule: {
      type: "between",
      members: frames.map(() => ({ frame: { type: "world" }, weight: 1 })),
    },
    of: frames,
    bodies: new Int32Array(0),
    statements: new Int32Array(0),
    moment: -1,
  };
}
