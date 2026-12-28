import type { IAutoMovieMotionTakeAnchor } from "@automovie/interface";

import type { IRatio } from "../edit-clock/IRatio";
import { activeLayers } from "../edit-clock/activeLayers";
import { activeSpans } from "../edit-clock/activeSpans";
import { displayTime } from "../edit-clock/displayTime";
import { frameTime } from "../edit-clock/frameTime";
import type { ProductionReader } from "../reader/ProductionReader";
import { playedFrame } from "./playedFrame";
import { playedHistory } from "./playedHistory";

/**
 * Compare the frames of two productions before a join, whose declarations up to
 * there are the same.
 *
 * A frame then follows from the motions of its plays, from the camera's pushes and
 * from the environment, which stands still. Where the motions, their inherited
 * paths and the pushes agree, the first frame of each set of plays stands for the others.
 *
 * @returns Why they differ, or null.
 */
export function comparePlayed(
  parent: Pick<ProductionReader, "bound" | "plays" | "frame">,
  child: Pick<ProductionReader, "plays" | "frame">,
  anchor: Pick<IAutoMovieMotionTakeAnchor, "outputSeconds" | "side">,
  same: (a: unknown, b: unknown) => boolean,
): string | null {
  const { edit } = parent.bound;
  const kept: Map<string, boolean> = new Map();
  function keeps(entryId: string): boolean {
    let known: boolean | undefined = kept.get(entryId);
    if (known === undefined) {
      const a = parent.plays.get(entryId);
      const b = child.plays.get(entryId);
      known = a === undefined || b === undefined ? a === b : (
        a.staged.motion.digest === b.staged.motion.digest &&
        same(a.pushes, b.pushes) &&
        ((a.staged.motion.history === b.staged.motion.history &&
          a.staged.motion.carried === b.staged.motion.carried) ||
          same(playedHistory(a.staged.motion), playedHistory(b.staged.motion)))
      );
      kept.set(entryId, known);
    }
    return known;
  }
  const compared: Set<string> = new Set();
  for (let index: number = 0; index < edit.count; ++index) {
    const time: IRatio = edit.boundaries.get(index) ??
      frameTime(index, edit.display.rate);
    const second: number = displayTime(time);
    if (
      second > anchor.outputSeconds ||
      (second === anchor.outputSeconds &&
      anchor.side === "before")
    )
      break;
    const spans = activeSpans(edit, time, false);
    const layers = edit.layers.length === 0 ? [] : activeLayers(edit, time, false);
    let allKept: boolean = true;
    for (let i: number = 0; i < spans.length; ++i) {
      if (!keeps(spans[i]!.entry.entryId)) {
        allKept = false;
        break;
      }
    }
    if (allKept) {
      for (let i: number = 0; i < layers.length; ++i) {
        if (!keeps(layers[i]!.entry.entryId)) {
          allKept = false;
          break;
        }
      }
    }
    if (allKept) {
      let key: string;
      if (spans.length === 1 && layers.length === 0) {
        const id: string = spans[0]!.entry.entryId;
        key = `${id.length}:${id}`;
      } else {
        key = "";
        for (let i: number = 0; i < spans.length; ++i) {
          const id: string = spans[i]!.entry.entryId;
          key += `${id.length}:${id};`;
        }
        for (let i: number = 0; i < layers.length; ++i) {
          const id: string = layers[i]!.entry.entryId;
          key += `${id.length}:${id};`;
        }
      }
      if (compared.has(key)) continue;
      compared.add(key);
    }
    const prior: ReturnType<ProductionReader["frame"]> = parent.frame(index);
    if (!prior.success) return "unavailable parent frame";
    const current: ReturnType<ProductionReader["frame"]> = child.frame(index);
    if (
      !current.success ||
      !same(playedFrame(prior.value), playedFrame(current.value))
    )
      return "changed played frame before the join";
  }
  return null;
}
