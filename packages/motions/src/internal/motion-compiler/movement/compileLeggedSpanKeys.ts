import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

/**
 * Lay a span act's keys on the film clock.
 *
 * Each span starts where the one before it ends. A key at a share of its span
 * interpolates the span's two ends, so shares 0 and 1 land exactly on them.
 */
export function compileLeggedSpanKeys(
  act: IAutoMovieMotionEquine.ISpans,
): IAutoMovieMotionMovementLeggedPose {
  const bounds: number[] = [act.start];
  for (const span of act.spans) {
    const from: number = bounds[bounds.length - 1]!;
    bounds.push(
      span.type === "length" ? from + span.seconds : span.at + span.wait,
    );
  }
  return {
    type: "leggedPose",
    entity: act.entity,
    table: act.table,
    body: act.body,
    ground: act.ground,
    ...(act.trajectory === undefined ? {} : { trajectory: act.trajectory }),
    keys: act.keys.map(
      ({ span, share, ...key }): IAutoMovieMotionLegged.IPoseKey => ({
        ...key,
        time: (1 - share) * bounds[span]! + share * bounds[span + 1]!,
      }),
    ),
  };
}
