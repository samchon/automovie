import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ILayerSpan } from "./ILayerSpan";
import { resolveScheduledInstant } from "./resolveScheduledInstant";

/**
 * Place a performer's layers on the film clock, in their order. A window may
 * name an instant of an earlier layer by that layer's anchor.
 */
export function prepareLayerSpans(
  performer: string,
  layers: readonly Context.IData<IAutoMovieMotionHumanLayer.IInput>[],
  timing: { readonly interval: IAutoMovieMotionInterval } & Pick<Reader, "actions" | "cues">,
): IAutoMovieResult<readonly ILayerSpan[], Registry.IRelative<string>, null> {
  const { interval } = timing;
  const anchors: Map<string, readonly Reader.IAnchor[]> = new Map();
  const spans: ILayerSpan[] = [];
  for (const [index, input] of layers.entries()) {
    if (input.type !== "scheduled") {
      spans.push({ index, layer: input.type === "wholeFilm" ? input.layer : input, ...interval, fade: 0 });
      continue;
    }
    const { layer, anchor, fade } = input;
    const path: readonly (string | number)[] = ["performers", performer, "layers", index];
    const edges: number[] = [];
    for (const edge of ["start", "end"] as const) {
      const at: Context.IData<AutoMovieMotionHumanScheduledInstant> | undefined = input[edge];
      const second: number | null = at === undefined ? interval[edge]
        : resolveScheduledInstant(performer, at, timing, anchors);
      if (second === null)
        return motionFailure("motion.layer", "reference", edge, "an instant of an action, a cue track or an earlier layer",
          `The ${edge} of layer ${index} of ${performer} names no single instant.`, [...path, edge]);
      edges.push(second);
    }
    const [start, end] = edges as [number, number];
    if (end <= start || end - start < 2 * fade)
      return motionFailure("motion.layer", "timing", end - start, "a window that holds both of its fades",
        `Layer ${index} of ${performer} lasts ${end - start} s with a fade of ${fade} s at each end.`, path);
    if (anchor !== undefined) {
      if (anchors.has(anchor) || timing.cues.some((cue) => cue.track === anchor) ||
          timing.actions.some((row) => row.performer === performer && row.action === anchor))
        return motionFailure("motion.layer", "duplicate", anchor, "a name no action, cue track or other layer has",
          `The anchor of layer ${index} of ${performer} is already taken.`, [...path, "anchor"]);
      anchors.set(anchor, [
        { name: "onset", filmSecond: start }, { name: "full", filmSecond: start + fade },
        { name: "offset", filmSecond: end - fade }, { name: "end", filmSecond: end },
      ]);
    }
    spans.push({ index, layer, start, end, fade });
  }
  return { success: true, value: spans };
}
