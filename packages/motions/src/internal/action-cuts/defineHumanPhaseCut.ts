import type { IAutoMovieMotionHumanCut } from "@automovie/interface";

/** State a cut from one cycle to another at an event both publish. */
export function defineHumanPhaseCut(
  props: IAutoMovieMotionHumanCut.IPhase,
): IAutoMovieMotionHumanCut.IRow {
  return {
    target: props.target,
    kind: "phase",
    window: props.window ?? "anytime",
    marker: props.marker,
    entry: props.marker,
    blend: props.blend ?? "smooth",
    keep: props.keep ?? ["stanceFoot"],
  };
}
