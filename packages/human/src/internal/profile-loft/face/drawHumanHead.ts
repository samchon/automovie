import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { lapHumanSkin } from "../limb/lapHumanSkin";
import { placeHumanSketches } from "../limb/placeHumanSketches";
import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";

const DETAIL: number = 2.8;

/** Directions of half a sketch in degrees: the back and the side of the head, the cheek, and the nose and the mouth. */
const TURNS: readonly number[] = [
  ...Array.from({ length: 21 }, (_, i) => -90 + 6 * i),
  ...Array.from({ length: 12 }, (_, i) => 33 + 3 * i),
  ...Array.from({ length: 16 }, (_, i) => 67.5 + 1.5 * i),
];
/**
 * Draw the head in level sketches from the neck to the vertex. Under the lids and
 * the lips, which are parts of their own, the skin steps back behind them.
 */
export function drawHumanHead(
  { tube, carry, steep }: IHumanHead, lids: IHumanLidOpening, mouth: IHumanMouth,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { from, to } = tube.reach;
  const places: number[] = [
    ...placeHumanSketches(tube, TURNS, STEP, [from, CHIN]),
    ...placeHumanSketches(tube, TURNS, FINE, [CHIN, BROW]).slice(1),
    ...placeHumanSketches(tube, TURNS, STEP, [BROW, to - CLOSE]).slice(1),
  ];
  const rows: AutoMovieVector3Tuple[][] = places.map((place) => {
    const half: AutoMovieVector3Tuple[] = TURNS.map((turn, i) => {
      const [x, y, z] = carry(tube.at(place, turn));
      const point: AutoMovieVector3Tuple = i === 0 || i === TURNS.length - 1
        ? [0, y, z]
        : [x, y, z];
      return turn > 0
        ? sinkUnderLips(sinkUnderLids(point, lids, steep), mouth, steep)
        : point;
    });
    return [
      ...half,
      ...half.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]),
    ];
  });
  const middle = (
    row: readonly AutoMovieVector3Tuple[],
  ): AutoMovieVector3Tuple =>
    [
      0,
      row.reduce((sum, [, y]) => sum + y, 0) / row.length,
      row.reduce((sum, [, , z]) => sum + z, 0) / row.length,
    ];
  return {
    detail: DETAIL,
    rows,
    start: middle(rows[0]!),
    end: carry(tube.at(to, 0)),
  };
}
/** Distances of the sketches in millimetres: under the chin, over the face from the chin to the brow, and over the vault. */
const CHIN: number = 1.3;
const BROW: number = 2.25;
const STEP: number = 6;
const FINE: number = 2.4;

/** The last sketch lies this share of a bone before the vertex. */
const CLOSE: number = 0.0006;
/** Under the lids the skin lies this far inside the eyeball's hollow, and under the lips this far behind the line where they meet, in millimetres. */
const FLOOR: number = 0.3;

const BEHIND: number = 2;

function sinkUnderLids(
  [x, y, z]: AutoMovieVector3Tuple, { eye, radius, beside, lap, shell }: IHumanLidOpening, steep: IHumanHead["steep"],
): AutoMovieVector3Tuple {
  // The skin before the ear lies far behind the outer corner, and the distance to the lids is looked up only before it.
  if (z < eye[2] - 2 * radius) return [x, y, z];
  const [left, up]: [number, number] = [x - eye[0], y - eye[1]];
  const share: number = beside(left, up);
  if (share >= 1) return [x, y, z];
  const floor: number = eye[2] + shell(radius - FLOOR, left, up);
  return [
    x,
    y,
    z - lapHumanSkin((1 - share) / (1 - lap)) * steep(x, y) - (1 - smoothHumanShare(share / lap)) * Math.max(0, z - floor),
  ];
}

function sinkUnderLips(
  [x, y, z]: AutoMovieVector3Tuple, { half, beside, breadth, lap, contact }: IHumanMouth, steep: IHumanHead["steep"],
): AutoMovieVector3Tuple {
  const [line, ahead] = contact(Math.min(1, x / half));
  // The borders are looked up only beside the mouth.
  if (x > half + breadth || Math.abs(y - line) > half || z < ahead - half)
    return [x, y, z];
  const off: number = beside(x, y);
  if (off >= breadth) return [x, y, z];
  return [
    x,
    y,
    z - lapHumanSkin((breadth - off) / (breadth - lap)) * steep(x, y) - (1 - smoothHumanShare(off / lap)) * Math.max(0, z - ahead + BEHIND),
  ];
}
