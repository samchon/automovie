import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/*
 * The tracing part's contact windows on a site frame's entity, one over
 * each stretch the path lies on the surface (action seconds), no load: a
 * path lies on a surface without bearing the body. A stretch of no length
 * opens none.
 */
export function humanTraceContacts(
  frame: IAutoMovieMotionFrameTarget,
  part: `${AutoMovieHumanSide}Hand` | `${AutoMovieHumanSide}Foot`,
  spans: readonly (readonly [number, number])[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  if (frame.type !== "site" || frame.entity === undefined) return [];
  const subject: string = frame.entity;
  return spans
    .filter(([from, to]: readonly [number, number]): boolean => to > from)
    .map(
      ([from, to]: readonly [number, number]): IAutoMovieMotionHumanContactWindow => ({
        kind: "bear",
        part,
        load: 0,
        support: { kind: "prop", subject },
        from: from / duration,
        to: to / duration,
      }),
    );
}
