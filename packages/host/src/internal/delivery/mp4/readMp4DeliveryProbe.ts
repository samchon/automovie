import type {
  IAutoMovieProductionAacDescription,
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProbe,
  IAutoMovieProductionVideoProfile,
} from "@automovie/interface";

import type { IAutoMovieHostDeliveryProbe } from "../../../delivery/IAutoMovieHostDeliveryProbe";
import type { IMp4Edit } from "./IMp4Edit";
import type { IMp4File } from "./IMp4File";
import type { IMp4Movie } from "./IMp4Movie";
import type { IMp4Presentation } from "./IMp4Presentation";
import type { IMp4SampleEntry } from "./IMp4SampleEntry";
import type { IMp4Track } from "./IMp4Track";
import { presentMp4Track } from "./presentMp4Track";
import { readMp4AacDescription } from "./readMp4AacDescription";
import { readMp4Movie } from "./readMp4Movie";
import { toSafeMp4Number } from "./toSafeMp4Number";

/**
 * Read the picture and sound facts a delivery profile is checked against from
 * an MP4 file's own boxes.
 *
 * Every track is listed with its language, codec and presented length. The
 * video facts describe the first video track and the audio facts every audio
 * track; how many tracks and which codecs a delivery may hold is for the check
 * that reads them.
 *
 * A sample table with more than one sample duration is reported with duration
 * 0, which the profile refuses as not constant. The first and last composition
 * times are their minimum and maximum. `color.resolved` is `srgb` only when the
 * `nclx` code points equal `srgb`, the sRGB identity the caller passes from
 * `render`, so the probe and the profile read one definition. An audio entry
 * other than `mp4a` is reported by its type with a zero AudioSpecificConfig,
 * which the profile refuses.
 *
 * @param file The file's `ftyp` and `moov` payloads; only these headers are
 *   read.
 * @param srgb The H.273 code points that spell sRGB
 *   (`AutoMovieRenderMp4SrgbColour`).
 * @throws Naming the box, when the file has no movie box or a malformed one.
 */
export function readMp4DeliveryProbe(
  file: IMp4File,
  srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
): IAutoMovieHostDeliveryProbe {
  if (file.readings) return file.readings.probe(srgb);
  return probeMovie(readMp4Movie(file), srgb);
}

/** Read the presentation of a parsed movie without walking its box headers again. */
export function probeMovie(
  movie: IMp4Movie,
  srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
): IAutoMovieHostDeliveryProbe {
  const video: IMp4Track | undefined = movie.tracks.find(
    ({ handler }: IMp4Track): boolean => handler === "vide",
  );
  return {
    tracks: movie.tracks.map(
      (track: IMp4Track): IAutoMovieHostDeliveryProbe.ITrack => {
        const presentation: IMp4Presentation = presentMp4Track(
          movie.timescale,
          track,
        );
        return {
          id: track.id,
          handler: track.handler,
          language: track.language,
          codec: track.entry.type,
          presentedSeconds:
            Number(presentation.duration) / Number(presentation.scale),
        };
      },
    ),
    video: video === undefined ? null : readVideo(movie, video, srgb),
    audio: movie.tracks
      .filter(({ handler }: IMp4Track): boolean => handler === "soun")
      .map(
        (track: IMp4Track): IAutoMovieProductionAudioProbe =>
          readAudio(movie, track),
      ),
  };
}

function readVideo(
  movie: IMp4Movie,
  track: IMp4Track,
  srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
): IAutoMovieProductionVideoProbe {
  const { type }: IMp4SampleEntry = track.entry;
  const aspect: Buffer | undefined = findBox(track.entry, "pasp", 8);
  const container: IAutoMovieProductionVideoProbe["color"]["container"] =
    readColour(track.entry);
  const duration: number = track.samples.delta ?? 0;
  const divisor: number = gcd(track.timescale, duration);
  return {
    kind: "video",
    container: "mp4",
    codec: type === "avc1" || type === "avc3" ? "h264" : type,
    runtimeSeconds: track.mediaDuration / track.timescale,
    frameRate: {
      numerator: track.timescale / divisor,
      denominator: duration / divisor,
    },
    brands: movie.brands,
    coded: track.entry.raster!,
    trackDisplay: track.display,
    trackMatrix: track.matrix as IAutoMovieProductionVideoProbe["trackMatrix"],
    pixelAspect:
      aspect === undefined
        ? { kind: "implicit-square" }
        : {
            kind: "explicit",
            hSpacing: aspect.readUInt32BE(0),
            vSpacing: aspect.readUInt32BE(4),
          },
    presentation: readClocks(movie, track),
    samples: { ...readTiming(track), duration, timescale: track.timescale },
    color: {
      container,
      resolved:
        container.kind === "nclx" &&
        container.primaries === srgb.primaries &&
        container.transfer === srgb.transfer &&
        container.matrix === srgb.matrix &&
        container.fullRange === srgb.fullRange
          ? { kind: "srgb", source: "container" }
          : { kind: "absent" },
    },
  };
}

/** The sample count and the extremes of the decode and composition times. */
function readTiming(
  track: IMp4Track,
): Omit<IAutoMovieProductionVideoProbe["samples"], "duration" | "timescale"> {
  let lastDts: number = 0;
  let firstCts: number | undefined;
  let lastCts: number | undefined;
  for (const { decodeTime, compositionTime } of track.samples) {
    lastDts = decodeTime;
    firstCts = Math.min(firstCts ?? compositionTime, compositionTime);
    lastCts = Math.max(lastCts ?? compositionTime, compositionTime);
  }
  return {
    count: track.samples.count,
    firstDts: 0,
    lastDts,
    firstCts: firstCts ?? 0,
    lastCts: lastCts ?? 0,
  };
}

function readColour(
  entry: IMp4SampleEntry,
): IAutoMovieProductionVideoProbe["color"]["container"] {
  const colour: Buffer | undefined = entry.boxes.find(
    ({ type, data }: IMp4SampleEntry["boxes"][number]): boolean =>
      type === "colr" && data.toString("latin1", 0, 4) === "nclx",
  )?.data;
  if (colour === undefined) return { kind: "absent" };
  if (colour.length < 11) throw new Error("the colr box is short");
  return {
    kind: "nclx",
    primaries: colour.readUInt16BE(4),
    transfer: colour.readUInt16BE(6),
    matrix: colour.readUInt16BE(8),
    fullRange: (colour[10]! & 0x80) !== 0,
  };
}

function readAudio(
  movie: IMp4Movie,
  track: IMp4Track,
): IAutoMovieProductionAudioProbe {
  const { type, sound }: IMp4SampleEntry = track.entry;
  let description: IAutoMovieProductionAacDescription = {
    codec: type,
    audioObjectType: 0,
    sampleRate: 0,
    channelCount: 0,
  };
  if (type === "mp4a") {
    const esds: Buffer | undefined = findBox(track.entry, "esds", 4);
    if (esds === undefined) throw new Error("missing esds box");
    description = readMp4AacDescription(esds, {
      type: "esds",
      start: 0,
      end: esds.length,
    });
  }
  const { priming }: IMp4Presentation = presentMp4Track(movie.timescale, track);
  return {
    kind: "audio",
    container: "mp4",
    codec: type === "mp4a" ? `mp4a.40.${description.audioObjectType}` : type,
    runtimeSeconds: track.movieDuration / movie.timescale,
    ...sound!,
    sampleCount: track.samples.count,
    primingSamples: toSafeMp4Number(priming / BigInt(movie.timescale)),
    timebase: readClocks(movie, track),
    sampleEntry: description,
  };
}

/** The clocks and edits both probes state. */
function readClocks(
  movie: IMp4Movie,
  track: IMp4Track,
): IAutoMovieProductionAudioProbe.ITimebase {
  return {
    movieTimescale: movie.timescale,
    mediaTimescale: track.timescale,
    movieDuration: track.movieDuration,
    mediaDuration: track.mediaDuration,
    edits: track.edits.map(
      (edit: IMp4Edit): IAutoMovieProductionAudioProbe.ITimebaseEdit => ({
        ...edit,
        segmentDuration: toSafeMp4Number(edit.segmentDuration),
        mediaTime: toSafeMp4Number(edit.mediaTime),
      }),
    ),
  };
}

/** The payload of the entry's one box of a type, refusing a repeated one. */
function findBox(
  entry: IMp4SampleEntry,
  type: string,
  bytes: number,
): Buffer | undefined {
  const found: IMp4SampleEntry["boxes"] = entry.boxes.filter(
    (box: IMp4SampleEntry["boxes"][number]): boolean => box.type === type,
  );
  if (found.length > 1) throw new Error(`repeated ${type} box`);
  if (found[0] !== undefined && found[0].data.length < bytes)
    throw new Error(`the ${type} box is short`);
  return found[0]?.data;
}

/** Euclid's greatest common divisor of two non-negative integers. */
function gcd(a: number, b: number): number {
  return b === 0 ? Math.max(a, 1) : gcd(b, a % b);
}
