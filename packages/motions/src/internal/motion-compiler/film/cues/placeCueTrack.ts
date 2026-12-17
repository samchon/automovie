import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { placeBeatCues } from "./placeBeatCues";
import { placeDialogueCues } from "./placeDialogueCues";
import { placeInstantCues } from "./placeInstantCues";
import { placeOrderCues } from "./placeOrderCues";
import { placePassingCues } from "./placePassingCues";
import { placePulseCues } from "./placePulseCues";
import { placeSectionWaveCues } from "./placeSectionWaveCues";

/**
 * Turn a declared cue track into its named film seconds. Instants written by
 * hand are the track already.
 *
 * @param track What the instants follow.
 * @param start Where a cast performer starts, for a front passing over one.
 * @returns The instants, or the refused row with the rows before it.
 */
export function placeCueTrack(
  track: readonly IAutoMovieScheduleCue[] | IAutoMovieMotionHumanCueTrack,
  start?: Parameters<typeof placePassingCues>[1],
): IAutoMovieResult<
  readonly IAutoMovieScheduleCue[],
  IAutoMovieMotionError,
  readonly IAutoMovieScheduleCue[] | null
> {
  if (!("type" in track)) return { success: true, value: track };
  switch (track.type) {
    case "sectionWave":
      return placeSectionWaveCues(track.wave);
    case "orders":
      return placeOrderCues(track.orders);
    case "instants":
      return {
        success: true,
        value: placeInstantCues(track.source, track.names),
      };
    case "beats":
      return placeBeatCues(track.beats);
    case "pulse":
      return placePulseCues(track);
    case "passing":
      return placePassingCues(track, start);
    case "dialogue":
      return placeDialogueCues(track.lines);
  }
}
