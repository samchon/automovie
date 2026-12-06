import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

function hasDirectDisplay(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
  allowSettledTransition: boolean = false,
): boolean {
  const { motion } = segment.composed;
  const { transition } = segment;
  return (
    person.ready === undefined &&
    person.layers.length === 0 &&
    person.overlays.length === 0 &&
    person.holds.length === 0 &&
    (transition === undefined ||
      (allowSettledTransition && transition.offset === undefined &&
        (transition.kind === "redirect" || transition.duration === 0))) &&
    segment.stops.length === 0 &&
    segment.anchors === undefined &&
    motion.limits.length === 0 &&
    motion.inputs.length === 0 &&
    segment.motion.physical !== true &&
    window.start >= segment.entryTime &&
    window.end <= segment.end
  );
}

export { hasDirectDisplay as hasDirectHumanDisplay };
