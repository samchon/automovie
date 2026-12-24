import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/**
 * Cut an interval where a body can jump, and leave out what it does not live
 * through.
 *
 * A place that jumps moves further than its speed says, so a proof by speed ends
 * there. A body can jump where it begins or ceases to exist, where another
 * placement begins, for it or for a body that holds it, and at an event of the
 * kind `change` or `impact` that names one of them.
 *
 * @returns Pieces of positive length in order. Both ends of a piece are to be
 *   tested as instants, from the side of the piece.
 */
export function stagedPieces(
  motion: Pick<IAutoMovieStagedMotion, "bodies" | "events">,
  body: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval[] {
  const cuts: Set<number> = new Set([interval.start, interval.end]);
  function cut(second: number): void {
    if (second > interval.start && second < interval.end) cuts.add(second);
  }
  // A holder counts while it holds, so its own cuts are read over that time alone.
  const chain: { readonly body: number; readonly start: number; readonly end: number }[] =
    [{ body, start: interval.start, end: interval.end }];
  const seen: Set<string> = new Set();
  for (const link of chain) {
    const { exists, placements } = motion.bodies[link.body]!;
    for (
      const { start, end } of
      [...exists, ...placements.map((
      placement,
    ): IAutoMovieMotionInterval => placement.interval)]
    )
      for (const second of [start, end])
        if (
        second >= link.start &&
        second <= link.end
      )
        cut(second);
    for (const event of motion.events)
      if ((event.kind === "change" ||
        event.kind === "impact") && event.bodies.includes(link.body) &&
        event.second >= link.start && event.second <= link.end) cut(event.second);
    for (const placement of placements) {
      if (placement.type !== "held") continue;
      const start: number = Math.max(link.start, placement.interval.start);
      const end: number = Math.min(link.end, placement.interval.end);
      const key: string = `${placement.body}:${start}:${end}`;
      if (start > end || seen.has(key)) continue;
      seen.add(key);
      chain.push({ body: placement.body, start, end });
    }
  }
  const seconds: readonly number[] = [...cuts].sort(
    (a: number, b: number): number => a - b,
  );
  return seconds.slice(1).map((
    end: number,
    i: number,
  ): IAutoMovieMotionInterval => ({ start: seconds[i]!, end }))
    .filter(({ start, end }): boolean =>
      motion.bodies[body]!.exists.some((life): boolean => life.start <= start && life.end >= end));
}
