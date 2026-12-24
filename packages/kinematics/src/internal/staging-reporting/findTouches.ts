import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingGoal,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { boundNumber } from "../motion-measuring/boundNumber";
import { findSite } from "../motion-measuring/findSite";
import { frameParts } from "../motion-measuring/frameParts";
import { listSolids } from "../motion-measuring/listSolids";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import type { IPairMeeting } from "./IPairMeeting";
import type { ITouch } from "./ITouch";
import type { ITouchLink } from "./ITouchLink";
import { askedTime } from "./askedTime";
import { groupBodies } from "./groupBodies";
import { statementBodies } from "./statementBodies";

/**
 * Find which links may touch each other and when.
 *
 * A relation joins the links of its frames, a goal brings its frame to another one, and what
 * goes through something else comes to its surface and leaves from it. The way to such a
 * touch and the way from it belong to it, up to the next second at which another statement
 * decides where one of both bodies is. Otherwise every approach would break the distance that
 * all others keep.
 *
 * A goal whose links keep the distance at its moment means no touch.
 */
export function findTouches(
  context: IMeasureContext,
  meetings: readonly IPairMeeting[],
): readonly ITouch[] {
  const { motion, staging } = context;
  const decisions: readonly IDecision[] = staging.statements.flatMap(
    (resolved) => findDecisions(context, resolved),
  );
  const widen = (
    { start, end }: IAutoMovieMotionInterval,
    links: readonly ITouchLink[],
  ): IAutoMovieMotionInterval => {
    const near: readonly number[] = decisions
      .filter(({ bodies }) => links.some(({ body }) => bodies.includes(body)))
      .map(({ second }) => second);
    return {
      start: Math.max(
        motion.interval.start,
        ...near.filter((second) => second < start),
      ),
      end: Math.min(
        motion.interval.end,
        ...near.filter((second) => second > end),
      ),
    };
  };
  const join = (
    by: ITouch["by"],
    a: readonly ITouchLink[],
    b: readonly ITouchLink[],
    core: IAutoMovieMotionInterval,
    depth: number,
  ): readonly ITouch[] =>
    a.length > 0 && b.length > 0
      ? [{ a, b, interval: widen(core, [...a, ...b]), core, by, depth }]
      : [];

  return [
    ...motion.relations.flatMap(({ a, b, interval }) => join("relation", linksOf(a), linksOf(b), interval, depthOf(context, a) + depthOf(context, b))),
    ...staging.statements.flatMap((resolved) => {
      if (resolved.statement.type !== "goal") return [];
      const { aim } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingGoal>;
      const time = askedTime(context, resolved);
      if (aim.type !== "frame" || typeof time === "string") return [];
      const [a, b] = resolved.frames.map(linksOf);
      return meet(context, a!, b!, time.interval.start) ? join("goal", a!, b!, time.interval, 0) : [];
    }),
    ...meetings.flatMap(({ a, b, interval, law }) =>
      law.type === "pass" ? join("passage", setTouchLinks(context, a, interval.start), setTouchLinks(context, b, interval.start), interval, 0) : []),
  ];
}

/** A second at which a statement decides where some bodies are. */
interface IDecision {
  readonly second: number;
  readonly bodies: readonly number[];
}

/** The seconds at which a statement begins or ends to decide where bodies are, or does so at one. */
function findDecisions(
  context: IMeasureContext,
  resolved: IAutoMovieResolvedStatement,
): readonly IDecision[] {
  const { type } = resolved.statement;
  if (
    type !== "relation" &&
    type !== "goal" &&
    type !== "keys" &&
    type !== "path" &&
    type !== "base"
  )
    return [];
  const time = askedTime(context, resolved);
  if (typeof time === "string") return [];
  const { start, end } = time.whole;
  const bodies: readonly number[] = statementBodies(resolved);
  const keys: readonly number[] = type === "keys"
    ? Array.from(
        resolved.moments,
        (moment) => context.schedule.seconds[moment]!,
      )
    : [];
  return [start, end, ...keys].filter((second) => !Number.isNaN(second)).map(
    (second) => ({ second, bodies }),
  );
}

/** The links that carry a frame. The world has none. */
function linksOf(frame: IAutoMovieResolvedFrame): readonly ITouchLink[] {
  const anchor: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
  return (anchor ? [anchor] : frameParts(frame)).flatMap(
    (part) => (part.type === "fixed" && part.body >= 0
      ? [{ body: part.body, link: part.link }]
      : []),
  );
}

/** How far the surface at a frame gives way at most, or 0 where its rig does not state it. */
function depthOf(
  { motion }: IMeasureContext,
  frame: IAutoMovieResolvedFrame,
): number {
  const anchor: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
  if (!anchor || anchor.site < 0) return 0;
  const { rig } = motion.bodies[anchor.body]!;
  const { material } = findSite(rig, anchor.site);
  const stated = rig.rig.materials?.find(({ id }) => id === material);
  return stated?.maximumCompression ?? stated?.pressed?.greatest ?? 0;
}

/** Whether links are nearer to each other at a second than two that have nothing to do with each other. */
function meet(
  context: IMeasureContext,
  a: readonly ITouchLink[],
  b: readonly ITouchLink[],
  second: number,
): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const { clearance, tolerance } = context.staging.staging;
  const set = (links: readonly ITouchLink[]): IAutoMovieResolvedSet => ({
    parts: links.map(({ body, link }) => ({
      body,
      links: Int32Array.of(link),
      solids: new Int32Array(0),
    })),
    carried: false,
  });
  const margin: number = Math.max(clearance?.margin ?? 0, tolerance.distance);
  const value = sourceMeasure(
    context, { type: "solids", a: set(a), b: set(b), inside: false }, { start: second, end: second },
    { least: boundNumber(margin), most: null, tolerance: tolerance.distance }, tolerance.distance / 4,
  )!.read(second, second > context.motion.interval.start ? "left" : "right");
  return value.type === "range" && value.first < margin;
}

/** All links of a group, with those of what it carries. */
function setTouchLinks(
  context: IMeasureContext,
  set: IAutoMovieResolvedSet,
  second: number,
): readonly ITouchLink[] {
  return [...groupBodies(context, set, second, "right")].flatMap((body) => {
    const { rig } = context.motion.bodies[body]!;
    const own = set.parts.find((part) => part.body === body);
    const single: ReadonlySet<number> = new Set(own?.solids);
    const links: Iterable<number> = own
      ? [
          ...own.links,
          ...listSolids(rig).flatMap(({ link }, number) => (single.has(number) ? [link] : [])),
        ]
      : rig.links.keys();
    return [...new Set(links)].map((link) => ({ body, link }));
  });
}
