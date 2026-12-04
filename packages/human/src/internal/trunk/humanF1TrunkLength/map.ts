import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import type { IAnchor } from "./IAnchor";
import { ANCHORS } from "./ANCHORS";
import { WINDOW_MM } from "./WINDOW_MM";
import { HIP } from "./HIP";
import { SUPRASTERNALE } from "./SUPRASTERNALE";
import { END } from "./END";
import { RUN } from "./RUN";
import { VAULT } from "./VAULT";
import { neckMove } from "./neckMove";
import type { IReading } from "./IReading";
import { reading } from "./reading";

export function map(
  frames: IAutoMovieHumanF1Placement.IFrames,
  crown?: AutoMovieVector3Tuple,
): AutoMovieHumanPathRuns.IMap {
  if (frames === AutoMovieHumanF1Placement.REFERENCE && crown === undefined)
    return AutoMovieHumanPathRuns.identity;
  const read: IReading = reading(frames, crown);
  if (
    read.shift === 0 &&
    read.trunk === 0 &&
    read.neck === 0 &&
    read.head === 0
  )
    return AutoMovieHumanPathRuns.identity;
  function jet(s: number): [number, number, number] {
    const t: [number, number, number] = trunkMove(s);
    const n: [number, number, number] = neckMove(s);
    const h: [number, number, number] = headMove(s);
    return [
      s +
        read.shift +
        read.trunk * t[0] +
        read.neck * n[0] +
        read.head * h[0],
      1 + read.trunk * t[1] + read.neck * n[1] + read.head * h[1],
      read.trunk * t[2] + read.neck * n[2] + read.head * h[2],
    ];
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}

/**
 * The trunk's corners on f1, mm: the hip centres, every anchor and
 * suprasternale.
 */
const CORNERS: readonly number[] = [
  HIP,
  ...ANCHORS.map((a: IAnchor): number => HIP + a.share * RUN),
  SUPRASTERNALE,
];

/** The trunk's move per millimetre of its change at each corner. */
const MOVES: readonly number[] = [
  0,
  ...ANCHORS.map((a: IAnchor): number => a.slope),
  1,
];

/*
 * The trunk's move per millimetre of its change at an f1 station, with its
 * first two derivatives: 0 below the hip centres' window, 1 above
 * suprasternale's.
 */
function trunkMove(s: number): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  let before: number = 0;
  for (let k: number = 0; k < CORNERS.length; ++k) {
    const after: number =
      k + 1 < CORNERS.length
        ? (MOVES[k + 1]! - MOVES[k]!) / (CORNERS[k + 1]! - CORNERS[k]!)
        : 0;
    const r: [number, number, number] = AutoMovieHumanPathRuns.rounded(
      s,
      CORNERS[k]!,
      WINDOW_MM,
    );
    for (let d: number = 0; d < 3; ++d)
      out[d] = out[d]! + (after - before) * r[d]!;
    before = after;
  }
  return out;
}

/*
 * The head's move per millimetre of its height's change at an f1 station,
 * with its first two derivatives: 0 below the vault's window, rising evenly
 * to 1 at the crown.
 */
function headMove(s: number): [number, number, number] {
  const r: [number, number, number] = AutoMovieHumanPathRuns.rounded(
    s,
    VAULT,
    WINDOW_MM,
  );
  const run: number = END - VAULT;
  return [r[0] / run, r[1] / run, r[2] / run];
}
