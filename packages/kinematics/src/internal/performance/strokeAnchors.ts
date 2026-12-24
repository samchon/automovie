import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanReachStrokeStage,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { repeatSeconds } from "../phase-clock/repeatSeconds";

/** Place the decisive point of every named cycle, or nothing when no stroke names one. */
export function strokeAnchors(
  part: IHumanAction.Part,
  instants: readonly Reader.IAnchor[],
): IAutoMovieResult<Readonly<Record<string, number>> | undefined, Registry.IRelative<string>, null> {
  const strokes: readonly Stroke[] = strokesOf(part).filter(
    (item: Stroke): boolean => item.events !== undefined || item.firstEvent !== undefined,
  );
  if (!strokes.length) return { success: true, value: undefined };
  const anchors: Record<string, number> = {};
  for (const { stroke, count, start, end, events, firstEvent } of strokes) {
    const from: number | undefined = instants.find(
      (item) => item.name === start,
    )?.filmSecond;
    const to: number | undefined = instants.find(
      (item) => item.name === end,
    )?.filmSecond;
    if (
      from === undefined ||
      to === undefined ||
      from >= to ||
      !Number.isSafeInteger(count) ||
      count <= 0
    )
      return motionFailure("motion.phase", "timing", count, "an ordered repeat window and positive count",
        "The first stroke has no measured cycle.", ["timing"]);
    const named: [string, number][] = [];
    if (firstEvent !== undefined) named.push([firstEvent, 1]);
    if (events !== undefined)
      for (
      let cycle: number = 1;
      cycle <= count;
      ++cycle
    )
      named.push([`${events}${cycle}`, cycle]);
    for (const [name, cycle] of named) {
      const at: number = from +
        (to -
        from) / count * repeatSeconds.point(stroke.type, cycle);
      // Two arms on one tool declare the same strokes.
      if (Object.hasOwn(anchors, name) && anchors[name] !== at)
        return motionFailure("motion.phase", "conflict", name, "one instant for each stroke event",
          `Two strokes emit this event ${Math.abs(anchors[name]! - at).toFixed(3)} s apart.`, ["timing"]);
      anchors[name] = at;
    }
  }
  return { success: true, value: anchors };
}

type Stroke = Context.IData<
  Pick<IAutoMovieMotionHumanRepeat.IOf<string>, "stroke" | "count" | "start" | "end" | "events" | "firstEvent">
>;

function strokesOf(part: IHumanAction.Part): readonly Stroke[] {
  if (part.type === "of") return [part.props];
  if (part.type === "reachBoth")
    return [...(part.props.left.stages ?? []), ...(part.props.right.stages ?? [])].filter(isStroke);
  if (
    !("props" in
    part) ||
    typeof part.props !== "object" ||
    !("stages" in
    part.props)
  )
    return [];
  return part.props.stages?.filter(isStroke) ?? [];
}

function isStroke(
  stage: { readonly type: string },
): stage is Context.IData<IAutoMovieMotionHumanReachStrokeStage<string>> {
  return stage.type === "stroke";
}
