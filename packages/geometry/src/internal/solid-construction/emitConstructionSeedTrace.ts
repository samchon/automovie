import type {
  IAutoMovieConstructionSeedTrace,
} from "../../geometry/construction/IAutoMovieConstructionSeedTrace";


export function emitConstructionSeedTrace(
  sink: IAutoMovieConstructionSeedTrace.Sink | undefined,
  event: IAutoMovieConstructionSeedTrace.IEvent,
): void {
  if (sink === undefined) return;
  sink({
    ...event,
    phase: event.phase !== null ? event.phase : null,
    start: event.start !== null ? event.start : null,
    chart: event.chart !== null ? [...event.chart] : null,
    gap: event.gap !== null ? event.gap : null,
  });
}
