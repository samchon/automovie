import type {
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readNodeTrack } from "../clip/readNodeTrack";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import { readTrackNumber } from "./readTrackNumber";
import { sweepClipLinks } from "./sweepClipLinks";

/** Read the recording at a second as its file states it: in steps, linear, spherical or by cubics. */
export function readClipFrame(
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  time: number,
  jumps: boolean,
): IClipFrame {
  const vector = (
    track: IAutoMovieTrack | null,
    rest: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    if (!track) return rest;
    const [x, y, z] = readNodeTrack(track, time, 3) as [number, number, number];
    return { x, y, z };
  };
  const turn = (
    track: IAutoMovieTrack | null,
    rest: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    if (!track) return rest;
    const [x, y, z, w] = readNodeTrack(
      track,
      time,
      4,
    ) as [number, number, number, number];
    return { x, y, z, w };
  };
  return {
    time, jumps,
    ...sweepClipLinks(links, ({ rest, translation, rotation, scale }) => ({
      translation: vector(translation, rest.translation),
      rotation: turn(rotation, rest.rotation),
      scale: vector(scale, rest.scale),
    })),
    numbers: Float64Array.from(numbers, (number) => readTrackNumber(number, time)),
  };
}
