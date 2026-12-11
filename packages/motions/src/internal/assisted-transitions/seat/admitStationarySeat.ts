import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
} from "@automovie/interface";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";


/** Check that world-space seat and foot plants survive retiming. */
export function admitStationarySeat(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const checked: Set<string> = new Set();
  for (const { part, support } of context.entry.supports) {
    if (part !== "seat" && part !== "leftFoot" && part !== "rightFoot")
      continue;
    if (support.kind === "person" || (support.kind === "prop" && !check(support.subject)))
      return refuse(support.subject);
  }
  return { success: true, value: end };

  function check(subject: string): boolean {
    if (checked.has(subject)) return true;
    checked.add(subject);
    const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const rests: boolean =
      reader.restsThrough?.(context.offset + end) ??
      (reader.prop.motion === undefined &&
        reader.prop.point === undefined &&
        reader.prop.poseAt === undefined &&
        reader.prop.mounted === undefined &&
        reader.prop.worn === undefined &&
        reader.prop.held === undefined);
    return rests;
  }
  function refuse(subject: string): ReturnType<typeof refuseHumanMotion> {
    return refuseHumanMotion({
      kind: "affordance",
      axis: "seat",
      value: subject,
      reason: "the transition needs fixed seat and foot supports",
      fix: "use stationary supports for the whole transition",
    });
  }
}
