import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ILayerSpan } from "./ILayerSpan";
import { resolveScheduledInstant } from "./resolveScheduledInstant";

/**
 * Place a performer's layers on the film clock, in their order. A window and a
 * display may name an instant of an earlier layer by that layer's anchor.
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
    const layer: Context.IData<IAutoMovieMotionHumanLayer> =
      input.type === "scheduled" || input.type === "wholeFilm"
        ? input.layer
        : input;
    const path: readonly (string | number)[] = [
      "performers",
      performer,
      "layers",
      index,
    ];
    const named: { readonly field: string; readonly at: Context.IData<AutoMovieMotionHumanScheduledInstant> }[] = [];
    if (input.type === "scheduled") for (
      const field of
      ["start", "end"] as const
    ) {
      const at: Context.IData<AutoMovieMotionHumanScheduledInstant> | undefined = input[field];
      if (at !== undefined) named.push({ field, at });
    }
    if (layer.type === "affect")
      for (
      const { name, time: at } of
      layer.displays
    )
      named.push({ field: name, at });
    const seconds: number[] = [];
    for (const { field, at } of named) {
      const second: number | null = resolveScheduledInstant(
        performer,
        at,
        timing,
        anchors,
      );
      if (second === null)
        return motionFailure("motion.layer", "reference", field, "an instant of an action, a cue track or an earlier layer",
          `The "${field}" of layer ${index} of ${performer} names no single instant.`, path);
      seconds.push(second);
    }
    if (input.type !== "scheduled") {
      spans.push({ index, layer, ...interval, fade: 0, onsets: seconds });
      continue;
    }

    const { anchor, fade } = input;
    const start: number = input.start === undefined
      ? interval.start
      : seconds.shift()!;
    const end: number = input.end === undefined
      ? interval.end
      : seconds.shift()!;
    if (end <= start || end - start < 2 * fade)
      return motionFailure("motion.layer", "timing", end - start, "a window that holds both of its fades",
        `Layer ${index} of ${performer} lasts ${end - start} s with a fade of ${fade} s at each end.`, path);
    if (anchor !== undefined) {
      if (anchors.has(anchor) || timing.cues.some((cue) => cue.track === anchor) ||
          timing.actions.some((row) => row.performer === performer && row.action === anchor))
        return motionFailure("motion.layer", "duplicate", anchor, "a name no action, cue track or other layer has",
          `The anchor of layer ${index} of ${performer} is already taken.`, [...path, "anchor"]);
      anchors.set(anchor, [
        { name: "onset", filmSecond: start },
        { name: "full", filmSecond: start + fade },
        { name: "offset", filmSecond: end - fade },
        { name: "end", filmSecond: end },
      ]);
    }
    spans.push({ index, layer, start, end, fade, onsets: seconds });
  }
  return { success: true, value: spans };
}
