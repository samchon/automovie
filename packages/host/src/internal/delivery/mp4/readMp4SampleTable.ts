import { formatCount } from "../../text/formatCount";
import type { IMp4Box } from "./IMp4Box";
import type { IMp4Sample } from "./IMp4Sample";
import type { IMp4SampleTable } from "./IMp4SampleTable";
import { readMp4Field } from "./readMp4Field";
import { readMp4OnlyChild } from "./readMp4OnlyChild";
import { toSafeMp4Number } from "./toSafeMp4Number";

/**
 * Read a track's `stbl` box: decode times from `stts`, composition offsets
 * from `ctts`, sizes from `stsz` or `stz2`, places from `stsc` with `stco` or
 * `co64`, and sync samples from `stss`.
 *
 * @throws When a box is missing or short, or when two of them count or place
 *   different numbers of samples.
 * @reference [ISO/IEC 14496-12](https://www.iso.org/standard/85596.html): sample table box structure
 */
export function readMp4SampleTable(
  movie: Buffer,
  table: IMp4Box,
): IMp4SampleTable {
  const times: IRuns = readRuns(movie, readMp4OnlyChild(movie, table, "stts"));
  const sizes: ISizes = readSizes(movie, table);
  const count: number = sizes.count;
  if (times.count !== count)
    throw new Error(
      `the stts box times ${formatCount(times.count, "sample")}, but the ${sizes.box} box sizes ${count}`,
    );
  const composition: IMp4Box | undefined = readMp4OnlyChild(
    movie,
    table,
    "ctts",
    true,
  );
  const offsets: IRuns | undefined =
    composition === undefined ? undefined : readRuns(movie, composition);
  if (offsets !== undefined && offsets.count !== count)
    throw new Error(
      `the ctts box offsets ${formatCount(offsets.count, "sample")} of ${count}`,
    );
  const chunks: IChunks = readChunks(movie, table);
  const placed: number = chunks.placed();
  if (placed < count)
    throw new Error(
      `the sample table places ${placed} of ${formatCount(count, "sample")}`,
    );
  const syncs: IMp4Box | undefined = readMp4OnlyChild(
    movie,
    table,
    "stss",
    true,
  );

  let timing: IMp4SampleTable["timing"] | undefined;
  let duration: bigint = 0n;
  let delta: number | null | undefined;
  for (let run: number = 0; run < times.runs; run++) {
    const [samples, ticks]: readonly [number, number] = times.at(run);
    if (samples === 0) continue;
    duration += BigInt(samples) * BigInt(ticks);
    delta = delta === undefined || delta === ticks ? ticks : null;
  }
  return {
    count,
    duration: toSafeMp4Number(duration),
    delta: delta ?? null,
    get timing(): IMp4SampleTable["timing"] {
      return (timing ??= readTiming(times, offsets));
    },
    *[Symbol.iterator](): Generator<IMp4Sample, void, undefined> {
      const deltas: Iterator<number> = expand(times);
      const shifts: Iterator<number> | undefined =
        offsets === undefined ? undefined : expand(offsets);
      const starts: Iterator<number> = syncNumbers(movie, syncs);
      const places: Iterator<IChunkSample> = chunks.walk();
      let nextSync: number | undefined = starts.next().value;
      let decodeTime: number = 0;
      let end: number = 0;
      for (let index: number = 0; index < count; index++) {
        // Samples lie back to back within a chunk.
        const { chunk }: IChunkSample = places.next().value;
        const offset: number = chunk ?? end;
        const size: number = sizes.at(index);
        end = offset + size;
        const sync: boolean = syncs === undefined || nextSync === index + 1;
        if (syncs !== undefined && sync) nextSync = starts.next().value;
        yield {
          decodeTime,
          compositionTime: decodeTime + (shifts?.next().value ?? 0),
          offset,
          size,
          sync,
        };
        decodeTime += deltas.next().value;
      }
    },
  };
}

/** Runs of (sample count, value), as `stts` and `ctts` store them. */
interface IRuns {
  /** Number of runs. */
  runs: number;
  /** Number of samples all runs cover. */
  count: number;
  at(run: number): readonly [samples: number, value: number];
}

function readRuns(movie: Buffer, box: IMp4Box): IRuns {
  // A `ctts` box of version 1 stores signed offsets.
  const signed: boolean =
    box.type === "ctts" && movie[readMp4Field(box, 0, 1)] === 1;
  const runs: number = movie.readUInt32BE(readMp4Field(box, 4, 4));
  const start: number = readMp4Field(box, 8, runs * 8);
  function at(run: number): readonly [number, number] {
    const entry: number = start + run * 8;
    return [
      movie.readUInt32BE(entry),
      signed ? movie.readInt32BE(entry + 4) : movie.readUInt32BE(entry + 4),
    ];
  }
  let count: number = 0;
  for (let run: number = 0; run < runs; run++) count += at(run)[0];
  return { runs, count, at };
}

/** Within an intersection of two runs only the ends can be extrema. */
function readTiming(times: IRuns, offsets?: IRuns): IMp4SampleTable["timing"] {
  let run: number = 0;
  let left: number = offsets === undefined ? times.count : 0;
  let shift: number = 0;
  let start: number = 0;
  let lastDts: number = 0;
  let firstCts: number = Infinity;
  let lastCts: number = -Infinity;
  for (let i: number = 0; i < times.runs; ++i) {
    const [count, ticks] = times.at(i);
    let samples: number = count;
    while (samples > 0) {
      while (left === 0) [left, shift] = offsets!.at(run++);
      const length: number = Math.min(left, samples);
      lastDts = start + (length - 1) * ticks;
      firstCts = Math.min(firstCts, start + shift);
      lastCts = Math.max(lastCts, lastDts + shift);
      start = lastDts + ticks;
      samples -= length;
      left -= length;
    }
  }
  return {
    firstDts: 0,
    lastDts,
    firstCts: times.count === 0 ? 0 : firstCts,
    lastCts: times.count === 0 ? 0 : lastCts,
  };
}

/** Each sample's value, run by run. */
function* expand(runs: IRuns): Generator<number, number, undefined> {
  for (let run: number = 0; run < runs.runs; run++) {
    const [samples, value]: readonly [number, number] = runs.at(run);
    for (let k: number = 0; k < samples; k++) yield value;
  }
  return 0;
}

interface ISizes {
  /** The box the sizes come from. */
  box: string;
  count: number;
  at(index: number): number;
}

function readSizes(movie: Buffer, table: IMp4Box): ISizes {
  const compact: IMp4Box | undefined = readMp4OnlyChild(
    movie,
    table,
    "stz2",
    true,
  );
  if (compact === undefined) {
    const box: IMp4Box = readMp4OnlyChild(movie, table, "stsz");
    const shared: number = movie.readUInt32BE(readMp4Field(box, 4, 4));
    const count: number = movie.readUInt32BE(readMp4Field(box, 8, 4));
    const start: number = readMp4Field(box, 12, shared === 0 ? count * 4 : 0);
    return {
      box: box.type,
      count,
      at: (index: number): number =>
        shared === 0 ? movie.readUInt32BE(start + index * 4) : shared,
    };
  }
  const bits: number = movie[readMp4Field(compact, 7, 1)]!;
  if (bits !== 4 && bits !== 8 && bits !== 16)
    throw new Error(`the stz2 box stores sizes of ${bits} bits, not 4, 8 or 16`);
  const count: number = movie.readUInt32BE(readMp4Field(compact, 8, 4));
  const start: number = readMp4Field(
    compact,
    12,
    Math.ceil((count * bits) / 8),
  );
  return {
    box: compact.type,
    count,
    at: (index: number): number =>
      bits === 16
        ? movie.readUInt16BE(start + index * 2)
        : bits === 8
          ? movie[start + index]!
          : // The earlier of two sizes is in the high half of its byte.
            (movie[start + (index >>> 1)]! >>> (index % 2 === 0 ? 4 : 0)) & 0x0f,
  };
}

/** One sample's place: its chunk's offset when it opens one. */
interface IChunkSample {
  chunk: number | undefined;
}

interface IChunks {
  /** How many samples the chunks hold. */
  placed(): number;
  walk(): Generator<IChunkSample, IChunkSample, undefined>;
}

function readChunks(movie: Buffer, table: IMp4Box): IChunks {
  const narrow: IMp4Box | undefined = readMp4OnlyChild(
    movie,
    table,
    "stco",
    true,
  );
  const box: IMp4Box | undefined =
    narrow ?? readMp4OnlyChild(movie, table, "co64", true);
  if (box === undefined) throw new Error("missing stco or co64 box");
  const bytes: number = narrow === undefined ? 8 : 4;
  const chunks: number = movie.readUInt32BE(readMp4Field(box, 4, 4));
  const start: number = readMp4Field(box, 8, chunks * bytes);
  function offset(chunk: number): number {
    const at: number = start + chunk * bytes;
    return narrow === undefined
      ? toSafeMp4Number(movie.readBigUInt64BE(at))
      : movie.readUInt32BE(at);
  }

  // Each `stsc` run holds from its first chunk, counted from 1, to the next
  // run's.
  const runBox: IMp4Box = readMp4OnlyChild(movie, table, "stsc");
  const runs: number = movie.readUInt32BE(readMp4Field(runBox, 4, 4));
  const runStart: number = readMp4Field(runBox, 8, runs * 12);
  let runsByChunk: ISpan[] | undefined;
  function spans(): ISpan[] {
    runsByChunk ??= Array.from({ length: runs }, (
      _: unknown,
      run: number,
    ): ISpan => {
      const at: number = runStart + run * 12;
      const next: number =
        run + 1 < runs ? movie.readUInt32BE(at + 12) - 1 : chunks;
      const first: number = movie.readUInt32BE(at) - 1;
      if (first < 0 || (run + 1 < runs && next <= first))
        throw new Error("the stsc box does not count its chunks upwards from 1");
      return {
        first,
        end: Math.min(next, chunks),
        samples: movie.readUInt32BE(at + 4),
      };
    });
    return runsByChunk;
  }
  return {
    placed: (): number =>
      spans().reduce(
        (sum: number, span: ISpan): number =>
          sum + Math.max(0, span.end - span.first) * span.samples,
        0,
      ),
    *walk(): Generator<IChunkSample, IChunkSample, undefined> {
      for (const span of spans())
        for (let chunk: number = span.first; chunk < span.end; chunk++)
          for (let k: number = 0; k < span.samples; k++)
            yield { chunk: k === 0 ? offset(chunk) : undefined };
      return { chunk: undefined };
    },
  };
}

/** Consecutive chunks that hold the same number of samples. */
interface ISpan {
  first: number;
  end: number;
  samples: number;
}

/** The sync samples' numbers, counted from 1 in rising order. */
function* syncNumbers(
  movie: Buffer,
  box: IMp4Box | undefined,
): Generator<number, undefined, undefined> {
  if (box === undefined) return undefined;
  const entries: number = movie.readUInt32BE(readMp4Field(box, 4, 4));
  const start: number = readMp4Field(box, 8, entries * 4);
  for (let entry: number = 0; entry < entries; entry++)
    yield movie.readUInt32BE(start + entry * 4);
  return undefined;
}
