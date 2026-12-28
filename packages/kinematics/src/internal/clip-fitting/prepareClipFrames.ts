import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieSampledChannel,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClipFrameReader } from "./ClipFrameReader";
import type { ClipReflections } from "./ClipReflections";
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
  readers?: Map<IAutoMovieTrack, (time: number) => IAutoMovieSampledChannel>,
  reflections?: ClipReflections,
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
  const shared = readers && begin === 0 ? tracks.map((track) => {
    const known = readers.get(track);
    if (known) return known;
    const prepared = AutoMovieGeometryKeyframesOperations.prepareSampleClip({
      ...clip, loop: "none", duration: Math.max(clip.duration, track.times.at(-1)!), tracks: [track],
    });
    const read = (time: number) => prepared.sample(time)[0]!;
    readers.set(track, read);
    return read;
  }) : undefined;
  const steps: number[] = [];
  if (!shared) tracks.forEach((track, i) => {
    if (track.interpolation === "step") steps.push(i);
  });
  const sample = shared ? undefined : AutoMovieGeometryKeyframesOperations.prepareSampleClip({
    ...clip,
    loop: "none",
    duration: end - begin,
    tracks: begin === 0
      ? [...tracks]
      : tracks.map((track) => ({
          ...track,
          times: track.times.map((time) => time - begin),
        })),
  }).sample;
  const linkTrackIndices: readonly {
    readonly translation: number;
    readonly rotation: number;
    readonly scale: number;
  }[] = links.map(({ translation, rotation, scale }) => ({
    translation: translation === null ? -1 : places.get(translation)!,
    rotation: rotation === null ? -1 : places.get(rotation)!,
    scale: scale === null ? -1 : places.get(scale)!,
  }));
  const linkIndex: Map<IClipLink, number> = new Map(
    links.map((link, index) => [link, index]),
  );
  const numberIndices: readonly { readonly track: number; readonly component: number }[] =
    numbers.map(({ track, component }) => ({
      track: places.get(track)!,
      component,
    }));
  return (time, jumps, stepTime) => {
    // A STEP's incoming value belongs to the preceding interval. Read
    // every continuing channel at the cut itself, without backing up time.
    const found = shared
      ? shared.map((read, i) => read(stepTime !== undefined && tracks[i]!.interpolation === "step" ? stepTime : time))
      : sample!(time - begin);
    if (!shared && stepTime !== undefined && steps.length) {
      const before = sample!(stepTime - begin);
      for (const i of steps) found[i] = before[i]!;
    }
    const signs = reflections?.get(time);
    const vector = (
      trackIdx: number,
      rest: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      if (trackIdx < 0) return rest;
      const row = found[trackIdx]!.value;
      if (signs) {
        const values = [row[0]!, row[1]!, row[2]!];
        for (const event of signs)
          if (event.track === tracks[trackIdx])
            values[event.axis] = (jumps ? event.before : event.after) ? -Number.MIN_VALUE : 0;
        return { x: values[0]!, y: values[1]!, z: values[2]! };
      }
      return { x: row[0]!, y: row[1]!, z: row[2]! };
    };
    const turn = (
      trackIdx: number,
      rest: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      if (trackIdx < 0) return rest;
      const row = found[trackIdx]!.value;
      return { x: row[0]!, y: row[1]!, z: row[2]!, w: row[3]! };
    };
    const outNumbers: Float64Array = new Float64Array(numberIndices.length);
    for (let i: number = 0; i < numberIndices.length; ++i) {
      const { track, component } = numberIndices[i]!;
      const value = found[track]!.value[component]!;
      outNumbers[i] = jumps && numbers[i]!.inverted?.has(time) ? -value : value;
    }
    return {
      time,
      jumps,
      ...sweepClipLinks(links, (link) => {
        const idx = linkTrackIndices[linkIndex.get(link)!]!;
        return {
          translation: vector(idx.translation, link.rest.translation),
          rotation: turn(idx.rotation, link.rest.rotation),
          scale: vector(idx.scale, link.rest.scale),
        };
      }),
      numbers: outNumbers,
    };
  };
}
