import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { HUMAN_NECK_LOOP_IDENTITY as IDENTITY } from "./HUMAN_NECK_LOOP_IDENTITY";
import type { IHumanNeckLoopCourse } from "./IHumanNeckLoopCourse";
import type { IHumanOverHeadMeasure } from "./IHumanOverHeadMeasure";
import type { INeckLoopBearing } from "./INeckLoopBearing";

/** Fit each wrist at the stops of one certified neck-loop course. */
export function prepareNeckLoopBearing(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IMeasure,
  route: IHumanNeckLoopCourse,
  { lifted, placed, release }: IHumanOverHeadMeasure,
  end: number,
): IAutoMovieResult<INeckLoopBearing, IAutoMovieMotionError, null> {
  const releasedEarly: boolean = route.path.released;
  const duration: number = placed - lifted;
  const clearSeconds: number = (duration * route.path.lengths[1]!) / route.lowering;
  const rest: number = duration - clearSeconds;
  const slide: number = releasedEarly
    ? 0
    : (duration * route.path.lengths[2]!) / route.lowering;
  const timing: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"lift" | "lifted" | "cleared" | "nape" | "placed" | "release">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "lift", length: lifted, fixed: true, event: false },
        { name: "lifted", length: clearSeconds, fixed: true, event: false },
        {
          name: "cleared",
          length: releasedEarly ? rest : slide,
          fixed: true,
          event: false,
        },
        {
          name: "nape",
          length: releasedEarly ? 0 : rest - slide,
          fixed: true,
          event: false,
        },
        { name: "placed", length: release - placed, fixed: true, event: false },
        {
          name: "release",
          length: end - release,
          fixed: true,
          event: false,
        },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: typeof timing.value = timing.value;
  const poses: readonly IAutoMovieRigidTransform[] = route.path.frames;
  const bearing: ReturnType<typeof AutoMovieMotionHumanCustody.share> = AutoMovieMotionHumanCustody.share(
    context,
    {
      phases,
      prop: props.prop,
      frame: { type: "world", transform: IDENTITY },
      recourse: [],
      holders: [
        { side: route.side, site: route.hold.id, end: "release" },
        {
          side: route.other,
          site: route.brace.id,
          ...(route.bothHeld ? {} : { start: "lifted" }),
          end: releasedEarly ? "cleared" : "release",
        },
      ],
      path: [
        { time: "start", pose: poses[0]! },
        { time: "lifted", pose: poses[1]! },
        { time: "cleared", pose: poses[2]! },
        ...(releasedEarly ? [] : [{ time: "nape" as const, pose: poses[3]! }]),
        { time: "placed", pose: poses.at(-1)! },
      ],
    },
  );
  if (!bearing.success) return withContactWarnings(bearing, timing);
  return withContactWarnings(
    {
      success: true,
      value: {
        part: bearing.value,
        ...(releasedEarly ? { assistRelease: phases.time("cleared") } : {}),
      },
    },
    timing,
    bearing,
  );
}
