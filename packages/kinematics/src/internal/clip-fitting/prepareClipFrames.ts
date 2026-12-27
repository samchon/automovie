import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import { sweepClipLinks } from "./sweepClipLinks";

/**
 * Read the recording at a second as its file states it: in steps, linear, spherical or by cubics.
 *
 * The keys are read by the sampler that plays a clip, so what is fitted is what would be played.
 * A key outside the duration still leads to the one inside it, so the clock that is read runs from
 * the first key to the last one.
 *
 * @param clip The recording, whose tracks are in order.
 */
export function prepareClipFrames(
  clip: IAutoMovieClip,
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
): ClipFrameReader {
  const tracks: readonly IAutoMovieTrack[] = [
    ...new Set([
      ...links.flatMap(({ used, translation, rotation, scale }) => (used ? [translation, rotation, scale] : [])),
      ...numbers.map(({ track }) => track),
    ]),
  ].filter((track) => track !== null);
  const places: ReadonlyMap<IAutoMovieTrack, number> = new Map(
    tracks.map((track, index) => [track, index]),
  );
  const begin: number = tracks.reduce(
    (least, { times }) => Math.min(least, times[0]!),
    0,
  );
  const end: number = tracks.reduce(
    (most, { times }) => Math.max(most, times.at(-1)!),
    clip.duration,
  );
  const { sample } = AutoMovieGeometryKeyframesOperations.prepareSampleClip({
    ...clip,
    loop: "none",
    duration: end - begin,
    tracks: begin === 0
      ? [...tracks]
      : tracks.map((track) => ({
          ...track,
          times: track.times.map((time) => time - begin),
        })),
  });
  return (time, jumps) => {
    const found = sample(time - begin);
    const valueOf = (track: IAutoMovieTrack): readonly number[] => found[places.get(
      track,
    )!]!.value;
    const vector = (
      track: IAutoMovieTrack | null,
      rest: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      if (!track) return rest;
      const [x, y, z] = valueOf(track);
      return { x: x!, y: y!, z: z! };
    };
    const turn = (
      track: IAutoMovieTrack | null,
      rest: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      if (!track) return rest;
      const [x, y, z, w] = valueOf(track);
      return { x: x!, y: y!, z: z!, w: w! };
    };
    return {
      time,
      jumps,
      ...sweepClipLinks(links, ({ rest, translation, rotation, scale }) => ({
        translation: vector(translation, rest.translation),
        rotation: turn(rotation, rest.rotation),
        scale: vector(scale, rest.scale),
      })),
      numbers: Float64Array.from(numbers, ({ track, component }) => valueOf(track)[component]!),
    };
  };
}
