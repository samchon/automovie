import { AutoMovieEngineComposition } from "@automovie/engine";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanChainCore,
} from "@automovie/interface";

import { EVENT as HUMAN_HIT_TRACK_EVENT } from "../human-hit-resolution/human-hit-track/EVENT";
import { name as humanHitTrackName } from "../human-hit-resolution/human-hit-track/name";
import { readHumanActionChainParts } from "./readHumanActionChainParts";
import { syncHumanActionChainApplyLatency as applyLatency } from "./syncHumanActionChainApplyLatency";

/** Align the last action to a cue, action event or hit without moving its prefix. */
export function syncHumanActionChain(
  node: IAutoMovieComposition,
  sync: IAutoMovieMotionHumanChainCore.ISync,
): IAutoMovieComposition {
  const parts: readonly IAutoMovieComposition[] =
    readHumanActionChainParts(node);
  const last: IAutoMovieComposition | undefined = parts.at(-1);
  if (last?.type === "at")
    throw new Error(
      `sync times an action once, and the last one is already synced to ${last.anchor}`,
    );
  if (last === undefined || last.type === "sequence")
    throw new Error("sync times an action; append one first");

  // Align by the start when the performance draws latency for the action.
  const align: string | undefined =
    sync.align ?? (sync.latency === undefined ? undefined : "start");
  const of: string | undefined =
    sync.hit === undefined ? sync.of : humanHitTrackName(sync.hit);
  if (of === undefined)
    throw new Error("sync names an instant: give `of` or `hit`");
  const event: string | undefined =
    sync.hit === undefined ? sync.event : HUMAN_HIT_TRACK_EVENT;
  const index: number | undefined =
    sync.hit === undefined ? sync.index : (sync.hit.index ?? 0);
  return {
    type: "sequence",
    parts: [
      ...parts.slice(0, -1),
      AutoMovieEngineComposition.at(
        of,
        sync.latency === undefined ? last : applyLatency(last, sync),
        sync.offset ?? 0,
        {
          ...(event === undefined ? {} : { event }),
          ...(index === undefined ? {} : { index }),
          ...(align === undefined ? {} : { align }),
        },
      ),
    ],
  };
}
