import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";

/*
 * The window's spans the path lies on the surface, in action seconds.
 */
export function prepareHumanTraceSurfaces(
  traced: IHumanTraceTimed,
): (start: number, end: number) => IHumanTraceSurface[] {
  const duration: number = traced.timed.duration;
  return (start: number, end: number): IHumanTraceSurface[] =>
    traced.timed.surfaces.map(
      (span: IHumanTracePathSpan): IHumanTraceSurface => ({
        start:
          span.from === 0
            ? start
            : start + (end - start) * (span.from / duration),
        end:
          span.to === duration
            ? end
            : start + (end - start) * (span.to / duration),
      }),
    );
}

/*
 * A span a path lies on the surface over, seconds.
 */
export interface IHumanTraceSurface {
  /*
   * Its first second.
   */
  start: number;

  /*
   * The second it ends at.
   */
  end: number;
}
