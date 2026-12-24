import type { IAutoMovieAuditEncodedPresentationProbe } from "@automovie/interface";

import { readFfmpegText } from "../ffmpeg/readFfmpegText";

/**
 * Read what FFmpeg lists of its first input's streams, under the names FFprobe
 * uses: codec, raster, pixel format and colour of a picture, rate and channels
 * of a sound. The listing has no exact times, so none is returned.
 *
 * FFmpeg writes the colour as `matrix/primaries/transfer`, or as one name when
 * the three have the same H.273 value.
 *
 * @param log Complete stderr of a successful run.
 * @returns The streams in the order of their indices.
 * @throws When the log lists no input stream or skips an index.
 * @reference FFmpeg, `libavcodec/avcodec.c`, `avcodec_string`.
 */
export function readDeliveryStreams(log: string): IDeliveryStream[] {
  const lines: string[] = readFfmpegText(log).split(/\r?\n/u);
  const first: number = lines.findIndex((line: string): boolean =>
    line.startsWith("Input #0,"),
  );
  const rest: string[] = first === -1 ? [] : lines.slice(first);
  const last: number = rest.findIndex(
    (line: string): boolean =>
      line === "Stream mapping:" || line.startsWith("Output #"),
  );
  const streams: IDeliveryStream[] = [];
  for (const line of last === -1 ? rest : rest.slice(0, last)) {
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

/** One fact of a listing: text up to a comma outside brackets. */
const FACT: RegExp = /(?:\([^)]*\)|\[[^\]]*\]|[^,([])+/gu;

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
  const facts: string[] = (detail.match(FACT) ?? []).map(
    (fact: string): string => fact.trim(),
  );
  const stream: IDeliveryStream = {
    codec_type: kind,
    codec_name: /^[^\s(]+/u.exec(facts[0] ?? "")?.[0] ?? "unknown",
  };
  if (kind === "video") {
    const picture: RegExpExecArray | null = /^([^\s(]+)(?:\(([^)]*)\))?/u.exec(
      facts[1] ?? "",
    );
    const size: RegExpExecArray | undefined = facts
      .map((fact: string): RegExpExecArray | null => /^(\d+)x(\d+)(?=\s|$)/u.exec(fact))
      .find((found: RegExpExecArray | null): found is RegExpExecArray => found !== null);
    return {
      ...stream,
      ...(picture === null ? {} : { pix_fmt: picture[1]! }),
      ...(size === undefined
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
