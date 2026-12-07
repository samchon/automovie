import type { IAutoMovieMotionHumanCut } from "@automovie/interface";

import { prepareHumanCutRow } from "./prepareHumanCutRow";

/** Declare and validate the matched marker of a cycle change. */
export function prepareHumanPhaseCut(
  props: IAutoMovieMotionHumanCut.IPhase,
): IAutoMovieMotionHumanCut.IRow {
  const authored: IAutoMovieMotionHumanCut.IRow = {
    target: props.target,
    kind: "phase",
    window: props.window ?? "anytime",
    marker: props.marker,
    entry: props.marker,
    blend: props.blend ?? "smooth",
    keep: props.keep ?? ["stanceFoot"],
  };
  prepareHumanCutRow(authored);
  return authored;
}
