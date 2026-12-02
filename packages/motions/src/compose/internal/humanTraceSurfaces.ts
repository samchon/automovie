import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";

/*
 * The window's spans the path lies on the surface, in action seconds.
 */
export function prepareHumanTraceSurfaces(
  traced: IHumanTraceTimed,
): (start: number, end: number) => IHumanTraceSurface[] {
  const total: number = traced.timed.end;
  return (start: number, end: number): IHumanTraceSurface[] =>
    traced.timed.surfaces.map(
      (span: IHumanTracePathSpan): IHumanTraceSurface => ({
        start:
          span.start === 0
            ? start
            : start + (end - start) * (span.start / total),
        end:
          span.end === total
            ? end
            : start + (end - start) * (span.end / total),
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
