import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

/** Lay each key at its share between its span's two ends. */
export function compileLeggedSpanKeys(
  act: IAutoMovieMotionEquine.ISpans,
): IAutoMovieMotionMovementLeggedPose {
  const bounds: number[] = [act.start];
  for (const span of act.spans)
    bounds.push(span.type === "length" ? bounds.at(-1)! + span.seconds : span.at + span.wait);
  return {
    type: "leggedPose",
    entity: act.entity,
    table: act.table,
    body: act.body,
    ground: act.ground,
    ...(act.trajectory === undefined ? {} : { trajectory: act.trajectory }),
    keys: act.keys.map(({ span, share, ...key }): IAutoMovieMotionLegged.IPoseKey =>
      ({ ...key, time: (1 - share) * bounds[span]! + share * bounds[span + 1]! })),
  };
}
