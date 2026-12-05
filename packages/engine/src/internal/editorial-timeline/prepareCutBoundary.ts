import type { IAutoMovieClip } from "@automovie/interface";

import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import { prepareMirrorClipTime } from "../keyframes/normalizeClipTime/prepareMirrorClipTime";
import { channelKey } from "../scene-graph/resolve/channelKey";
import type { CutBoundary } from "./CutBoundary";
import { cutBoundaryFault } from "./cutBoundaryFault";
import type { ICutBoundaryFault } from "./ICutBoundaryFault";
import type { CutBoundaryReader } from "./CutBoundaryReader";
import { stepsAt } from "./stepsAt";

/**
 * Prepare one clip list once and read it at shot-local seconds, sharing the
 * inclusive sample by second and the outgoing left-limit check by second.
 * A preparation throw becomes the fault every read returns.
 */
export function prepareCutBoundary(
  clips: readonly IAutoMovieClip[],
): CutBoundaryReader {
  try {
    const objects: ReturnType<typeof prepareSampleClipSequence> =
      prepareSampleClipSequence(clips);
    const places: Map<string, number> = new Map(
      objects.keys.map((key, place) => [key, place]),
    );
    const sources = clips.map((clip) => ({
      clip,
      mirror:
        clip.loop === "mirror" && clip.duration > 0
          ? prepareMirrorClipTime(clip.duration)
          : undefined,
      tracks: clip.tracks.map((track) => ({
        track,
        place: places.get(channelKey(track.channel))!,
      })),
    }));
    const samples: Map<number, CutBoundary> = new Map();
    const left: Map<number, CutBoundary> = new Map();
    return (time, outgoing): CutBoundary => {
      let boundary: CutBoundary | undefined = samples.get(time);
      if (boundary === undefined) {
        try {
          boundary = { success: true, places, channels: objects.sample(time) };
        } catch (error) {
          boundary = cutBoundaryFault(error);
        }
        samples.set(time, boundary);
      }
      if (!outgoing || !boundary.success) return boundary;
      const known: CutBoundary | undefined = left.get(time);
      if (known !== undefined) return known;
      // Playback grants authority to the latest first key, breaking ties by
      // later clip order. Only that track can make the inclusive sample unsafe.
      const starts: number[] = objects.keys.map((): number => -Infinity);
      const discontinuities: boolean[] = [];
      for (const { clip, mirror, tracks } of sources) {
        const repeated: boolean = clip.loop === "repeat" && clip.duration > 0;
        const reflected = mirror?.(time);
        const local: number =
          reflected?.time ?? (repeated ? time % clip.duration : time);
        const wraps: boolean = repeated && local === 0;
        for (const { track, place } of tracks) {
          const first: number = track.times[0]!;
          if (first > time || first < starts[place]!) continue;
          starts[place] = first;
          discontinuities[place] =
            first === time ||
            wraps ||
            (reflected?.reversedFromLeft !== true && stepsAt(track, local));
        }
      }
      const result: CutBoundary = { ...boundary, discontinuities };
      left.set(time, result);
      return result;
    };
  } catch (error) {
    const fault: ICutBoundaryFault = cutBoundaryFault(error);
    return (): CutBoundary => fault;
  }
}
