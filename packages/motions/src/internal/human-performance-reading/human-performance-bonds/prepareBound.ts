import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";

/**
 * A bound target's frame as the binding goes on, read as the wearer's played
 * action reads its inputs (`AutoMovieMotionHumanFrame.at` on the segment
 * playing then, or the last one begun before), so the limb's offset from the
 * site is taken in the site's own frame and the limb does not step when the
 * site is turned.
 */
export function prepareBound(
  self: IHumanPerformanceState,
  wearer: string,
  target: IAutoMovieMotionFrameTarget,
): (t: number) => IAutoMovieRigidTransform {
  if (target.type === "world")
    return (): IAutoMovieRigidTransform => target.transform;
  const segments: readonly IAutoMovieMotionHumanSegment[] =
    readHumanPerformancePerson(self, wearer).segments;
  return (t: number): IAutoMovieRigidTransform => {
    const segment: IAutoMovieMotionHumanSegment | undefined =
      segments.find(
        (s: IAutoMovieMotionHumanSegment): boolean =>
          s.entryTime <= t && t < s.end,
      ) ??
      [...segments].reverse().find(
        (s: IAutoMovieMotionHumanSegment): boolean => s.offset <= t,
      );
    const context: IAutoMovieMotionHumanSegment["context"] =
      segment === undefined ? segments[0]!.context : segment.context;
    return AutoMovieMotionHumanFrame.prepareAt(context, { target })(
      t - context.offset,
    );
  };
}
