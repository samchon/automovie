import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IHumanTraceSurface } from "./humanTraceSurfaces";

/*
 * The tracing part's contact windows on a site frame's entity, one over
 * each stretch the path lies on the surface (action seconds), no load: a
 * path lies on a surface without bearing the body. A stretch of no length
 * opens none.
 */
export function prepareHumanTraceContacts(
  frame: IAutoMovieMotionFrameTarget,
  part: `${AutoMovieHumanSide}Hand` | `${AutoMovieHumanSide}Foot`,
): (
  spans: readonly IHumanTraceSurface[],
  duration: number,
) => IAutoMovieMotionHumanContactWindow[] {
  if (frame.type !== "site" || frame.entity === undefined)
    return (): IAutoMovieMotionHumanContactWindow[] => [];
  const subject: string = frame.entity;
  return (
    spans: readonly IHumanTraceSurface[],
    duration: number,
  ): IAutoMovieMotionHumanContactWindow[] =>
    spans
      .filter(({ start, end }: IHumanTraceSurface): boolean => end > start)
      .map(
        ({
          start,
          end,
        }: IHumanTraceSurface): IAutoMovieMotionHumanContactWindow => ({
          kind: "bear",
          part,
          load: 0,
          support: { kind: "prop", subject },
          start: start / duration,
          end: end / duration,
        }),
      );
}
