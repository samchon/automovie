import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import type { ILookQuieted } from "./ILookQuieted";

/**
 * The window of a look with a quiet eye: opened early enough that the eyes,
 * turning for `eyes` seconds, rest on the target the performer's quiet-eye
 * duration (`AutoMovieMotionHumanVariation.anticipation`) before the aimed
 * movement opens, and closed no sooner than its fall after the decisive
 * instant; never before the act's start nor past its end, and never later or
 * shorter than the window as given. Without a quiet eye the window is as
 * given and nothing is read.
 */
export function quietLook<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.IAt<Instant>,
  window: IAutoMovieMotionInfluence,
  eyes: number,
): ILookQuieted {
  if (props.quiet === undefined) return { window, variations: [] };
  const lead: IAutoMovieMotionHumanVariation.IAnticipated =
    AutoMovieMotionHumanVariation.anticipation(context, {});
  const on: number = props.phases.time(props.quiet.opens) - lead.gaze;
  const start: number = Math.max(0, Math.min(window.start, on - eyes));
  const end: number = Math.min(
    props.phases.end,
    Math.max(window.end, props.phases.time(props.quiet.decisive) + window.fall),
  );
  return {
    window: { ...window, start: start, end: end },
    // The quiet eye's reading, which `anticipation` lists after the posture's.
    variations: lead.uses.slice(1, 2),
  };
}
