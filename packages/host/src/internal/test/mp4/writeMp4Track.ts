import { writeMp4Box } from "./writeMp4Box";
import { writeMp4Words } from "./writeMp4Words";

/** One `trak` box with every header that ISO/IEC 14496-12 makes mandatory. */
export function writeMp4Track(props: {
  id?: number;
  /** The media handler, such as `vide` or `soun`. */
  handler: string;
  /** Media ticks per second. */
  timescale: number;
  /** Three letters, or absent for a file that names no language. */
  language?: string;
  /** The name of the track in its user data; absent, a track without one. */
  name?: string;
  /** The whole payload of the user data, in place of a name. */
  data?: Buffer;
  /** The sample entry; absent, an entry of zero fields. */
  entry?: Buffer;
  /** Edits as [movie ticks, media time, 16.16 rate]; the rate is 1 when absent. */
  edits?: readonly (readonly [number, number, number?])[];
  /** Decode times as [sample count, media ticks]. */
  times: readonly (readonly [number, number])[];
  /** The boxes after `stts`; absent, one chunk of one-byte samples. */
  table?: readonly Buffer[];
}): Buffer {
  const count: number = props.times.reduce(
    (sum: number, [samples]: readonly [number, number]): number =>
      sum + samples,
    0,
  );
  const duration: number = props.times.reduce(
    (sum: number, [samples, delta]: readonly [number, number]): number =>
      sum + samples * delta,
    0,
  );
  const language: Buffer = Buffer.alloc(4);
  language.writeUInt16BE(
    [...(props.language ?? "")].reduce(
      (packed: number, letter: string): number =>
        packed * 32 + letter.charCodeAt(0) - 0x60,
      0,
    ),
  );
  const data: Buffer | undefined =
    props.data ??
    (props.name === undefined
      ? undefined
      : writeMp4Box("name", Buffer.from(props.name, "utf8")));
  return writeMp4Box(
    "trak",
    writeMp4Box(
      "tkhd",
      writeMp4Words(0, 0, 0, props.id ?? 1, 0, 0, 0, 0, 0, 0),
      writeMp4Words(65_536, 0, 0, 0, 65_536, 0, 0, 0, 1_073_741_824, 0, 0),
    ),
    ...(props.edits === undefined
      ? []
      : [
          writeMp4Box(
            "edts",
            writeMp4Box(
              "elst",
              writeMp4Words(
                0,
                props.edits.length,
                ...props.edits.flatMap(
                  ([segment, mediaTime, rate]: readonly [
                    number,
                    number,
                    number?,
                  ]): number[] => [segment, mediaTime, rate ?? 65_536],
                ),
              ),
            ),
          ),
        ]),
    writeMp4Box(
      "mdia",
      writeMp4Box(
        "mdhd",
        writeMp4Words(0, 0, 0, props.timescale, duration),
        language,
      ),
      writeMp4Box(
        "hdlr",
        writeMp4Words(0, 0),
        Buffer.from(props.handler, "latin1"),
        Buffer.alloc(13),
      ),
      writeMp4Box(
        "minf",
        writeMp4Box(
          "stbl",
          writeMp4Box(
            "stsd",
            writeMp4Words(0, 1),
            props.entry ??
              writeMp4Box("none", Buffer.alloc(props.handler === "vide" ? 78 : 28)),
          ),
          writeMp4Box(
            "stts",
            writeMp4Words(0, props.times.length, ...props.times.flat()),
          ),
          ...(props.table ?? [
            writeMp4Box("stsz", writeMp4Words(0, 1, count)),
            writeMp4Box("stsc", writeMp4Words(0, 1, 1, count, 1)),
            writeMp4Box("stco", writeMp4Words(0, 1, 0)),
          ]),
        ),
      ),
    ),
    ...(data === undefined ? [] : [writeMp4Box("udta", data)]),
  );
}
