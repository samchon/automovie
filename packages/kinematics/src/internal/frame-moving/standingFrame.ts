import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { frameMotion } from "./frameMotion";
import { isStanding } from "./isStanding";
import { placeStarts } from "./placeStarts";

/**
 * Place a frame that has not moved in the world before the end of an interval: one of the
 * world, one on the root of a fixed body that nothing has led away from its start, or a
 * derived frame made strictly from world frames and `held` snapshots frozen at or before the
 * interval's start. `null` stands for any other frame.
 *
 * @param props.sections What gives each root its place, with the bases.
 * @param props.pieces Finished pieces available to evaluate frozen `held` snapshots.
 */
export function standingFrame(props: {
  readonly timed: Pick<ITimed, "passes" | "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>;
  readonly sections: readonly IRootSection[];
  readonly frame: IAutoMovieResolvedFrame;
  readonly interval: IAutoMovieMotionInterval;
  readonly pieces?: readonly IAutoMovieResolvedPieces[];
}): IAutoMovieStagingResult<IAutoMovieRigidTransform | null> {
  const { sections, frame, interval, pieces } = props;
  const { staging, schedule } = props.timed;
  if (frame.type !== "fixed") {
    if (
      pieces === undefined ||
      !isFrozenDerived(frame, schedule.seconds, interval.start)
    )
      return { success: true, value: null };
    const placed = frameMotion(
      props.timed,
      pieces,
      [frame],
      interval.start,
      "right",
    );
    if (!placed.success) return placed;
    return { success: true, value: placed.value[0]!.at };
  }
  if (frame.body === -1) return { success: true, value: frame.transform };
  const begin: number = schedule.seconds[staging.bodies[frame.body]!.from]!;
  if (
    frame.link !== 0 ||
    !isStanding(staging, sections, frame.body, { start: begin, end: interval.end })
  )
    return { success: true, value: null };
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
    props.timed,
  );
  if (!starts.success) return starts;
  const own: IAutoMovieResolvedPose.IBody | undefined = starts.value.bodies.find(
    (one) => one.body === frame.body,
  );
  return {
    success: true,
    value: own === undefined
      ? null
      : AutoMovieGeometryRigidTransform.prepareCompose(own.root)(
          frame.transform,
        ),
  };
}

/** Whether a derived frame is constant for all seconds `>= at` (made only of world frames and past/starting `held` frames). */
function isFrozenDerived(
  frame: IAutoMovieResolvedFrame,
  seconds: Float64Array,
  at: number,
): boolean {
  if (frame.type === "fixed") return frame.body === -1;
  if (frame.type !== "derived") return false;
  if (frame.rule.type === "held") return seconds[frame.moment]! <= at;
  if (
    frame.bodies.length === 0 &&
    (frame.rule.type === "offset" ||
      frame.rule.type === "aligned" ||
      frame.rule.type === "carried" ||
      frame.rule.type === "between" ||
      frame.rule.type === "aimed")
  )
    return frame.of.every((inner) => isFrozenDerived(inner, seconds, at));
  return false;
}
