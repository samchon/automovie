import type { IAutoMovieEngineRefusal } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import type { IFractureCapture } from "./IFractureCapture";

/** Read the staged pieces at their replacement and release cue. */
export function prepareFractureCapture(
  { source, end }: Pick<AutoMovieMotionProp.IFractureFall, "source" | "end">,
):
  | IAutoMovieMotionPreparationSuccess<IFractureCapture>
  | IAutoMovieEngineRefusal<"span" | "source"> {
  const instant: Readonly<IAutoMovieMotionEntityPlan.IInstant> = source.instant;
  const { time }: Readonly<IAutoMovieMotionEntityPlan.IInstant> = instant;
  if (!(time < end))
    return {
      success: false,
      type: "span",
      axis: "end",
      value: end,
      feasible: null,
      fix: "End the fall after the fracture cue.",
    };
  const placed: AutoMovieMotionProp.IFracturePlacement | null = source.at(time);
  if (placed === null || placed.shards.length === 0)
    return {
      success: false,
      type: "source",
      axis: "source.instant",
      value: time,
      feasible: null,
      fix: "Provide a fracture with pieces placed at its cue.",
    };
  return {
    success: true,
    value: { ...placed, instant: { ...instant }, scope: { start: time, end } },
  };
}
