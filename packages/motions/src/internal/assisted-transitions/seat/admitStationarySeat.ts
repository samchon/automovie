import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Check that world-space seat and foot plants survive retiming. */
export function admitStationarySeat(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): void {
  const checked: Set<string> = new Set();
  for (const { part, support } of context.entry.supports) {
    if (part !== "seat" && part !== "leftFoot" && part !== "rightFoot")
      continue;
    if (support.kind === "prop") check(support.subject);
    if (support.kind === "person") refuse(support.subject);
  }
  function check(subject: string): void {
    if (checked.has(subject)) return;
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
    if (!rests) refuse(subject);
  }
  function refuse(subject: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "seat",
      value: subject,
      reason: "the transition needs fixed seat and foot supports",
      fix: "use stationary supports for the whole transition",
    });
  }
}
