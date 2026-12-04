import type { IHumanTracePathSpan } from "../../internal/trace-timing/IHumanTracePathSpan";
import type { IHumanTraceTimed } from "../../internal/trace-timing/IHumanTraceTimed";

export namespace humanTraceSurfaces {
  /*
   * The window's spans the path lies on the surface, in action seconds.
   */
  export function prepare(
    traced: IHumanTraceTimed,
  ): (start: number, end: number) => readonly ISpan[] {
    if (!("timed" in traced)) {
      const { surfaces } = traced.beats;
      return (): readonly ISpan[] => surfaces;
    }
    const { timed } = traced;
    const total: number = timed.end;
    return (start: number, end: number): ISpan[] =>
      timed.surfaces.map(
        (span: IHumanTracePathSpan): ISpan => ({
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
  export function stops(
    spans: readonly ISpan[],
    start: number,
    end: number,
  ): number[] {
    return [
      ...new Set([
        start,
        ...spans.flatMap((span: ISpan): number[] => [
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
  export interface ISpan {
    /*
     * Its first second.
     */
    start: number;

    /*
     * The second it ends at.
     */
    end: number;
  }
}
