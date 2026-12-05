import type { IAutoMovieProductionVideoProbe } from "@automovie/interface";

import type { IMp4Box } from "./IMp4Box";
import { readMp4Field } from "./readMp4Field";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

/**
 * A video track's sample count, constant duration and timestamp bounds.
 */
type ISampleTiming = Omit<
  IAutoMovieProductionVideoProbe["samples"],
  "timescale"
>;

/**
 * Read the decode times from `stts` and the composition offsets from `ctts`.
 */
export function readMp4SampleTiming(movie: Buffer, table: IMp4Box): ISampleTiming {
  const decode: IMp4Box = readMp4OnlyChild(movie, table, "stts");
  const runs: number = movie.readUInt32BE(readMp4Field(decode, 4, 4));
  const deltas: number[] = [];
  let count: number = 0;
  let lastDts: number = 0;
  let time: number = 0;
  for (let run: number = 0; run < runs; run++) {
    const at: number = readMp4Field(decode, 8 + run * 8, 8);
    const samples: number = movie.readUInt32BE(at);
    const delta: number = movie.readUInt32BE(at + 4);
    if (samples === 0) continue;
    deltas.push(delta);
    count += samples;
    lastDts = time + (samples - 1) * delta;
    time += samples * delta;
  }
  const constant: boolean = deltas.every(
    (delta: number): boolean => delta === deltas[0],
  );

  // Composition time is decode time plus the sample's offset; without `ctts`
  // every offset is zero.
  let firstCts: number = 0;
  let lastCts: number = lastDts;
  const composition: IMp4Box | undefined = readMp4OnlyChild(
    movie,
    table,
    "ctts",
    true,
  );
  if (composition !== undefined) {
    const signed: boolean = movie[readMp4Field(composition, 0, 1)] === 1;
    const entries: number = movie.readUInt32BE(readMp4Field(composition, 4, 4));
    const dts: number[] = decodeTimes(movie, decode, runs);
    firstCts = Infinity;
    lastCts = -Infinity;
    let sample: number = 0;
    for (let entry: number = 0; entry < entries; entry++) {
      const at: number = readMp4Field(composition, 8 + entry * 8, 8);
      const repeat: number = movie.readUInt32BE(at);
      const offset: number = signed
        ? movie.readInt32BE(at + 4)
        : movie.readUInt32BE(at + 4);
      for (
        let k: number = 0;
        k < repeat && sample < dts.length;
        k++, sample++
      ) {
        firstCts = Math.min(firstCts, dts[sample]! + offset);
        lastCts = Math.max(lastCts, dts[sample]! + offset);
      }
    }
  }
  return {
    count,
    duration: constant && deltas.length > 0 ? deltas[0]! : 0,
    firstDts: 0,
    lastDts,
    firstCts,
    lastCts,
  };
}

/**
 * Every sample's decode time, from the `stts` runs.
 */
function decodeTimes(movie: Buffer, decode: IMp4Box, runs: number): number[] {
  const times: number[] = [];
  let time: number = 0;
  for (let run: number = 0; run < runs; run++) {
    const at: number = readMp4Field(decode, 8 + run * 8, 8);
    const samples: number = movie.readUInt32BE(at);
    const delta: number = movie.readUInt32BE(at + 4);
    for (let k: number = 0; k < samples; k++, time += delta) times.push(time);
  }
  return times;
}
