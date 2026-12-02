import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";

/*
 * The window's spans the path lies on the surface, in action seconds.
 */
export function prepareHumanTraceSurfaces(
  { timed }: IHumanTraceTimed,
): (start: number, end: number) => IHumanTraceSurface[] {
  const total: number = timed.end;
  return (start: number, end: number): IHumanTraceSurface[] =>
    timed.surfaces.map(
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
 * The two endpoints and every pen transition, in order. A transition
 * borders at least one surface span.
 */
export function humanTraceStops(
  spans: readonly IHumanTraceSurface[],
  start: number,
  end: number,
): number[] {
  return [
    ...new Set([
      start,
      ...spans.flatMap((span: IHumanTraceSurface): number[] => [
        span.start,
        span.end,
      ]),
      end,
    ]),
  ];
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
