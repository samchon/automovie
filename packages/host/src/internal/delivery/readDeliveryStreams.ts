import type { IAutoMovieAuditEncodedPresentationProbe } from "@automovie/interface";

import { readFfmpegText } from "../ffmpeg/readFfmpegText";

/**
 * Read the first input's stream descriptions from the media encoder's stderr
 * listing: codec, raster, pixel format and colour of a picture, rate and
 * channels of a sound. The listing has no exact times, so none is returned.
 *
 * Colour metadata is written as `matrix/primaries/transfer`, or as one name
 * when the three have the same H.273 value.
 *
 * @param log Complete stderr of a successful run.
 * @returns The streams in the order of their indices.
 * @throws When the log lists no input stream or skips an index.
 */
export function readDeliveryStreams(log: string): IDeliveryStream[] {
  const streams: IDeliveryStream[] = [];
  let input: boolean = false;
  for (const [raw] of log.matchAll(/[^\r\n]+/gu)) {
    const line: string = readFfmpegText(raw);
    if (!input) {
      input = line.startsWith("Input #0,");
      continue;
    }
    if (line === "Stream mapping:" || line.startsWith("Output #")) break;
    const match: RegExpExecArray | null = STREAM.exec(line);
    if (match === null) continue;
    if (Number(match[1]) !== streams.length)
      throw new Error(`FFmpeg listed no stream ${streams.length} of the file`);
    streams.push(readStream(match[2]!.toLowerCase(), match[3]!));
  }
  if (streams.length === 0)
    throw new Error("FFmpeg listed no stream of the file");
  return streams;
}

type IDeliveryStream = Omit<
  IAutoMovieAuditEncodedPresentationProbe.IStream,
  "time_base" | "duration_ts" | "start_time" | "avg_frame_rate"
>;

const STREAM: RegExp =
  /^\s+Stream #0:(\d+)(?:\[[^\]]*\])?(?:\([^)]*\))?: ([A-Za-z]+): (.*)$/u;

/** Keep commas inside complete bracketed groups with their stream field. */
function readFacts(detail: string): string[] {
  const facts: string[] = [];
  // An unmatched opener separates fields. Avoid searching the same suffix for each one.
  const lastRound: number = detail.lastIndexOf(")");
  const lastSquare: number = detail.lastIndexOf("]");
  let start: number = 0;
  for (let i: number = 0; i < detail.length; ++i) {
    const character: string = detail[i]!;
    if (character === "(" && i < lastRound) {
      i = detail.indexOf(")", i + 1);
    } else if (character === "[" && i < lastSquare) {
      i = detail.indexOf("]", i + 1);
    } else if (character === "," || character === "(" || character === "[") {
      if (start < i) facts.push(detail.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (start < detail.length) facts.push(detail.slice(start).trim());
  return facts;
}

/** Layouts whose name does not count the channels. */
const NAMED_LAYOUTS: Readonly<Record<string, number>> = {
  mono: 1,
  stereo: 2,
  downmix: 2,
  quad: 4,
  hexagonal: 6,
  octagonal: 8,
  cube: 8,
  hexadecagonal: 16,
};

function readStream(kind: string, detail: string): IDeliveryStream {
  const facts: string[] = readFacts(detail);
  const stream: IDeliveryStream = {
    codec_type: kind,
    codec_name: /^[^\s(]+/u.exec(facts[0] ?? "")?.[0] ?? "unknown",
  };
  if (kind === "video") {
    const picture: RegExpExecArray | null = /^([^\s(]+)(?:\(([^)]*)\))?/u.exec(
      facts[1] ?? "",
    );
    let size: RegExpExecArray | null = null;
    for (const fact of facts) {
      size = /^(\d+)x(\d+)(?=\s|$)/u.exec(fact);
      if (size !== null) break;
    }
    return {
      ...stream,
      ...(picture === null ? {} : { pix_fmt: picture[1]! }),
      ...(size === null
        ? {}
        : { width: Number(size[1]), height: Number(size[2]) }),
      ...readColour(picture?.[2]?.split(", ") ?? []),
    };
  }
  if (kind === "audio") {
    const rate: string | undefined = /^(\d+) Hz$/u.exec(facts[1] ?? "")?.[1];
    const layout: string | undefined = facts[2];
    const channels: number | undefined =
      layout === undefined ? undefined : countChannels(layout);
    return {
      ...stream,
      ...(rate === undefined ? {} : { sample_rate: rate }),
      ...(layout === undefined ? {} : { channel_layout: layout }),
      ...(channels === undefined ? {} : { channels }),
    };
  }
  return stream;
}

/** The range and colour among the facts in brackets after a pixel format. */
function readColour(
  facts: readonly string[],
): Pick<
  IDeliveryStream,
  "color_range" | "color_space" | "color_primaries" | "color_transfer"
> {
  const range: string | undefined = facts.find(
    (fact: string): boolean => fact === "tv" || fact === "pc",
  );
  // What else stands there is a depth such as `10 bpc` and the field order.
  const colour: string | undefined = facts.find(
    (fact: string): boolean =>
      fact !== range && !/ bpc$|^progressive$| first/u.test(fact),
  );
  const names: string[] = colour?.split("/") ?? [];
  const [matrix, primaries = matrix, transfer = matrix]: string[] = names;
  return {
    ...(range === undefined ? {} : { color_range: range }),
    ...(matrix === undefined
      ? {}
      : {
          color_space: matrix,
          color_primaries: primaries!,
          color_transfer: transfer!,
        }),
  };
}

/** Channels of a layout: `5.1(side)` has six, `3 channels` three. */
function countChannels(layout: string): number | undefined {
  const counted: string | undefined = /^(\d+) channels/u.exec(layout)?.[1];
  if (counted !== undefined) return Number(counted);
  const groups: string[] = /^[\d.]+/u.exec(layout)?.[0].split(".") ?? [];
  return groups.length < 2 || groups.includes("")
    ? NAMED_LAYOUTS[layout]
    : groups.reduce(
        (sum: number, group: string): number => sum + Number(group),
        0,
      );
}
