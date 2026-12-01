import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";

/*
 * The window's spans the path lies on the surface, in action seconds.
 */
export function humanTraceSurfaces(
  traced: IHumanTraceTimed,
  from: number,
  to: number,
): (readonly [number, number])[] {
  const duration: number = traced.timed.duration;
  return traced.timed.surfaces.map(
    (span: IHumanTracePathSpan): readonly [number, number] => [
      span.from === 0 ? from : from + (to - from) * (span.from / duration),
      span.to === duration ? to : from + (to - from) * (span.to / duration),
    ],
  );
}
