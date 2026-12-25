import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { isStanding } from "./isStanding";
import { placeStarts } from "./placeStarts";

/**
 * Place a frame that has not moved in the world before the end of an interval: one of the
 * world, or one on the root of a fixed body that nothing has led away from its start. `null`
 * stands for any other frame.
 *
 * @param props.sections What gives each root its place, with the bases.
 */
export function standingFrame(props: {
  readonly timed: Pick<ITimed, "passes" | "staging" | "schedule">;
  readonly sections: readonly IRootSection[];
  readonly frame: IAutoMovieResolvedFrame;
  readonly interval: IAutoMovieMotionInterval;
}): IAutoMovieStagingResult<IAutoMovieRigidTransform | null> {
  const { sections, frame, interval } = props;
  const { staging, schedule } = props.timed;
  if (frame.type !== "fixed") return { success: true, value: null };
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
