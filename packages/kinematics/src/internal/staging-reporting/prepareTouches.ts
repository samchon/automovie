import { AutoMovieGeometrySortedSearchOperations } from "@automovie/geometry";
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
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import type { ITouch } from "./ITouch";
import type { ITouchLink } from "./ITouchLink";
import { askedTime } from "./askedTime";
import { statementBodies } from "./statementBodies";

/**
 * Prepare to tell which links may touch each other and when, in any movement at the same seconds.
 *
 * A relation joins the links of its frames and a goal brings its frame to another one.
 * Their approaches and departures extend to the next decision about either body.
 * A passage permits overlap only during its declared meeting. The pair law handles it.
 *
 * A goal whose links keep the distance at its moment means no touch. That is all that a movement
 * decides, so the touches themselves are found once and every movement gets the same ones.
 *
 * @param context Any motion of the staging at its seconds.
 */
export function prepareTouches(
  context: IMeasureContext,
): (context: IMeasureContext) => readonly ITouch[] {
  const { motion, staging } = context;
  // A world goal has no pair of links. Its time still limits the approach
  // to any other touch, so skip decisions only when none can exist.
  if (
    motion.relations.length === 0 &&
    !staging.statements.some(({ statement, frames }) =>
      statement.type === "goal" && statement.aim.type === "frame" &&
      linksOf(frames[0]!).length > 0 && linksOf(frames[1]!).length > 0,
    )
  ) return () => [];
  const { searchSorted } = AutoMovieGeometrySortedSearchOperations;
  const decisions: readonly number[][] = staging.bodies.map(() => []);
  for (const resolved of staging.statements) {
    const seconds: readonly number[] = findDecisions(context, resolved);
    if (seconds.length > 0)
      for (const body of new Set(statementBodies(resolved)))
        decisions[body]?.push(...seconds);
  }
  for (const seconds of decisions) seconds.sort((a, b) => a - b);
  const widen = (
    { start, end }: IAutoMovieMotionInterval,
    links: readonly ITouchLink[],
  ): IAutoMovieMotionInterval => {
    let [from, to]: [number, number] = [
      motion.interval.start,
      motion.interval.end,
    ];
    for (const body of new Set(links.map((link) => link.body))) {
      const seconds: readonly number[] = decisions[body]!;
      const before: number | undefined = seconds[searchSorted(seconds, start, "left") -
        1];
      const behind: number | undefined = seconds[searchSorted(
        seconds,
        end,
        "right",
      )];
      if (before !== undefined && before > from) from = before;
      if (behind !== undefined && behind < to) to = behind;
    }
    return { start: from, end: to };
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

  const relations: readonly ITouch[] = motion.relations.flatMap(
    ({ a, b, interval }) =>
      join(
        "relation",
        linksOf(a),
        linksOf(b),
        interval,
        depthOf(context, a) + depthOf(context, b),
      ),
  );
  const goals: readonly ITouch[] = staging.statements.flatMap((resolved) => {
    if (resolved.statement.type !== "goal") return [];
    const { aim } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingGoal>;
    const time = askedTime(context, resolved);
    if (aim.type !== "frame" || typeof time === "string") return [];
    const [a, b] = resolved.frames.map(linksOf);
    return join("goal", a!, b!, time.interval, 0);
  });
  return (movement) => [
    ...relations,
    ...goals.filter(({ a, b, core }) => meet(movement, a, b, core.start)),
  ];
}

/** The seconds at which a statement begins or ends to decide where bodies are, or does so at one. */
function findDecisions(
  context: IMeasureContext,
  resolved: IAutoMovieResolvedStatement,
): readonly number[] {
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
  const keys: readonly number[] = type === "keys"
    ? Array.from(
        resolved.moments,
        (moment) => context.schedule.seconds[moment]!,
      )
    : [];
  return [start, end, ...keys].filter((second) => second < Infinity);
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
