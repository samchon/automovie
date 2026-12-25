import type {
  IAutoMovieExportTimeline,
  IAutoMovieSequenceClipKey,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IOtioClip } from "./IOtioClip";
import type { IOtioTrack } from "./IOtioTrack";

/**
 * Lay each layer above the entries of a cut on a track of its own, from the bottom up.
 *
 * A gap fills the time before each clip. A clip that starts before the one below it on
 * its track ends is seen from there on, and one without a whole frame is left out.
 * A track states no opacity and no window, so over takes of the shots a clip that covers
 * a part of the picture is written over all of it, with its coverage as metadata. The
 * delivered film shows that coverage already.
 *
 * @param frames Output frames that a clip starts and ends at.
 * @param clipOf Lays a play with its media on the given frames.
 * @param losses Told of what the tracks hold less exactly than the film.
 * @reference [OpenTimelineIO](https://opentimelineio.readthedocs.io/en/stable/tutorials/otio-timeline-structure.html): a later child of a stack covers the ones before it
 */
export function planOtioLayers(
  { sequence, cut, frameRate, media }: IAutoMovieExportTimeline,
  frames: (
    clip: IAutoMovieSequenceDisplay.IClip,
    at: string,
  ) => readonly [number, number],
  clipOf: (
    clip: IAutoMovieSequenceDisplay.IClip,
    place: Pick<IOtioClip, "at" | "entry" | "first" | "end">,
  ) => IOtioClip,
  losses: IAutoMovieExportTimeline.ILoss[],
): IOtioTrack[] {
  // The clips are counted on from the entries, layer by layer.
  let entry: number = cut.length;
  return (sequence.layers ?? []).map(
    ({ id, clips }: IAutoMovieSequenceDisplay.ILayer, layer: number): IOtioTrack => {
      const laid: IOtioClip[] = [];
      let cursor: number = 0;
      for (const [index, clip] of clips.entries()) {
        const position: number = entry++;
        const at: string = `sequence.layers[${layer}].clips[${index}]`;
        const tell = (reason: string): void => {
          losses.push({ kind: "layer", path: at, reason });
        };
        const { central, playbackRate } = clip.play;
        if (
          !(
            Math.abs(central.start) < Infinity &&
            playbackRate > 0 &&
            playbackRate < Infinity
          )
        ) {
          tell(`Clip "${clip.entryId}" names no moment or no speed of its shot, so it is left out.`);
          continue;
        }
        const [begin, end]: readonly [number, number] = frames(clip, at);
        const first: number = Math.max(begin, cursor);
        if (!(first < end && end < Infinity)) {
          tell(`Clip "${clip.entryId}" has no whole frame of its own on its layer, so it is left out.`);
          continue;
        }
        if (first > begin)
          tell(`Clip "${clip.entryId}" starts before its layer is free, so it is seen from output frame ${first}.`);
        if (first > cursor)
          laid.push({
            kind: "gap",
            at,
            entry: position,
            name: "",
            first: cursor,
            end: first,
            range: {
              start: 0,
              startRate: frameRate,
              duration: first - cursor,
              durationRate: frameRate,
            },
            scalar: 1,
            path: null,
            available: null,
            transition: null,
          });
        const missed: number =
          ((first - begin) * frameRate.denominator) / frameRate.numerator;
        const written: IOtioClip = clipOf(
          missed === 0
            ? clip
            : {
                ...clip,
                play: {
                  ...clip.play,
                  central: {
                    ...central,
                    start: central.start + missed * playbackRate,
                  },
                },
              },
          { at, entry: position, first, end },
        );
        if (media.type === "shots" && !coversAll(clip.weights)) {
          written.weights = clip.weights;
          tell(`OpenTimelineIO states no opacity, window or outline of a clip, so "${clip.entryId}" covers the whole picture under it. Its coverage stands in the metadata of the clip.`);
        }
        laid.push(written);
        cursor = end;
      }
      return { layer: id, clips: laid };
    },
  );
}

/** Whether a clip hides everything under it for as long as it is shown. */
function coversAll(
  weights: readonly IAutoMovieSequenceClipKey[] | undefined,
): boolean {
  return (weights ?? []).every(
    ({ weight, crop, place, matte }: IAutoMovieSequenceClipKey): boolean =>
      weight === 1 && !crop && !place && !matte,
  );
}
