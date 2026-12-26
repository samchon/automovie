import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { lapHumanSkin } from "../limb/lapHumanSkin";
import { placeHumanSketches } from "../limb/placeHumanSketches";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";

/** Reference head height (menton to vertex, mm) at which cell and sketch spacings are calibrated. */
const REF_HEIGHT: number = 220;
const DETAIL: number = 1.4;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [1.0, 1.8];

/** Directions of half a sketch in degrees: the back and the side of the head, the cheek, the outer half of the eye, and the nose and the mouth. */
const TURNS: readonly number[] = [
  ...Array.from({ length: 21 }, (_, i) => -90 + 6 * i), ...Array.from({ length: 5 }, (_, i) => 33 + 3 * i),
  ...Array.from({ length: 14 }, (_, i) => 46.5 + 1.5 * i), ...Array.from({ length: 31 }, (_, i) => 67.5 + 0.75 * i),
];
/** Distances of the sketches at the reference head height: under the chin, over the face from the chin to the brow, and over the vault. */
const CHIN: number = 1.3;
const BROW: number = 2.25;
const STEP: number = 6;
const FINE: number = 2.4;
/** The last sketch lies this share of a bone before the vertex. */
const CLOSE: number = 0.0006;

/** Under the lids the skin recesses this share of the eyeball radius inside the socket, and under the lips this share of the half-mouth behind the contact line. */
const FLOOR_SHARE: number = 0.3 / 12;
const BEHIND_SHARE: number = 2 / 25;

/**
 * Draw the head in level sketches from the neck to the vertex. Under the lids and
 * the lips, which are parts of their own, the skin steps back behind them.
 *
 * @param lids Openings of the left eye, and in the mirror of the right one where it differs.
 */
export function drawHumanHead(
  { tube, carry, steep, landmarks }: IHumanHead, lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening], mouth: IHumanMouth,
): AutoMovieGeometryLoftAssembly.ISketch {
  const height: number = Math.max(100, landmarks.vertex[1] - landmarks.menton[1]);
  const scale: number = height / REF_HEIGHT;
  const detail: number = Math.max(DETAIL_BOUNDS[0], Math.min(DETAIL_BOUNDS[1], DETAIL * scale));
  const step: number = STEP * scale;
  const fine: number = FINE * scale;
  const { from, to } = tube.reach;
  const places: number[] = [
    ...placeHumanSketches(tube, TURNS, step, [from, CHIN]), ...placeHumanSketches(tube, TURNS, fine, [CHIN, BROW]).slice(1),
    ...placeHumanSketches(tube, TURNS, step, [BROW, to - CLOSE]).slice(1),
  ];
  const rows: AutoMovieVector3Tuple[][] = places.map((place) => {
    const bare: AutoMovieVector3Tuple[] = TURNS.map((turn, i) => {
      const [x, y, z] = carry(tube.at(place, turn));
      return i === 0 || i === TURNS.length - 1 ? [0, y, z] : [x, y, z];
    });
    const sink = (own: IHumanLidOpening): AutoMovieVector3Tuple[] => bare.map((point, i) =>
      (TURNS[i]! > 0 ? sinkUnderLips(sinkUnderLids(point, own, steep), mouth, steep) : point));
    const left: AutoMovieVector3Tuple[] = sink(lids[0]);
    const right: AutoMovieVector3Tuple[] = lids[1] ? sink(lids[1]) : left;
    return [...left, ...right.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z])];
  });
  const middle = (row: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple =>
    [0, row.reduce((sum, [, y]) => sum + y, 0) / row.length, row.reduce((sum, [, , z]) => sum + z, 0) / row.length];
  return { detail, rows, places, start: middle(rows[0]!), end: carry(tube.at(to, 0)) };
}

function sinkUnderLids(
  [x, y, z]: AutoMovieVector3Tuple, { eye, radius, beside, under, shell }: IHumanLidOpening, steep: IHumanHead["steep"],
): AutoMovieVector3Tuple {
  // The skin before the ear lies far behind the outer corner, and the distance to the lids is looked up only before it.
  if (z < eye[2] - 2 * radius) return [x, y, z];
  const [left, up]: [number, number] = [x - eye[0], y - eye[1]];
  const way: number = 1 - beside(left, up) / under;
  if (way <= 0) return [x, y, z];
  const floor: number = eye[2] + shell(radius * (1 - FLOOR_SHARE), left, up);
  return [x, y, z - goUnder(way, z - floor) - lapHumanSkin(way) * steep(x, y)];
}

/** Part of the way down to the floor under a part. It starts so late that the skin has left the part slowly before. */
function goUnder(way: number, deep: number): number {
  return way * way * way * Math.max(0, deep);
}

function sinkUnderLips(
  [x, y, z]: AutoMovieVector3Tuple, { half, beside, under, middle, contact }: IHumanMouth, steep: IHumanHead["steep"],
): AutoMovieVector3Tuple {
  // Gate on lateral span, vertical band, and 2D rim proximity before querying the depth of the face.
  if (x > half + under) return [x, y, z];
  const side: number = Math.min(1, x / half);
  if (Math.abs(y - middle(side)) > half) return [x, y, z];
  const way: number = 1 - beside(x, y) / under;
  if (way <= 0) return [x, y, z];
  const [, ahead] = contact(side);
  if (z < ahead - half) return [x, y, z];
  return [x, y, z - goUnder(way, z - ahead + BEHIND_SHARE * half) - lapHumanSkin(way) * steep(x, y)];
}
