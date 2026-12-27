import {
  AutoMovieGeometryUnitStepOperations as U,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";
import { lapHumanSkin } from "../limb/lapHumanSkin";
import { placeHumanSketches } from "../limb/placeHumanSketches";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { borderHumanJaw } from "./borderHumanJaw";

/** Reference head height (menton to vertex, mm) at which cell and sketch spacings are calibrated. */
const REF_HEIGHT: number = 220;
const DETAIL: number = 1.4;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [1.0, 1.8];

/** Directions of half a sketch in degrees: the back and the side of the head, the cheek, the outer half of the eye, and the nose and the mouth. */
const TURNS: readonly number[] = [
  ...Array.from({ length: 21 }, (_, i) => -90 + 6 * i),
  ...Array.from({ length: 5 }, (_, i) => 33 + 3 * i),
  ...Array.from({ length: 14 }, (_, i) => 46.5 + 1.5 * i),
  ...Array.from({ length: 31 }, (_, i) => 67.5 + 0.75 * i),
];
/** Distances of the sketches at the reference head height: on the neck, over the face from the border of the jaw to the brow, and over the vault. */
const BROW: number = 2.25;
const STEP: number = 6;
const FINE: number = 2.4;
/** Place over the border of the jaw from which the sketches are the level sections of the form again. */
const LEVEL: number = 1.9;
/** The last sketch lies this share of a bone before the vertex. */
const CLOSE: number = 0.0006;

/** Under the lids the skin recesses this share of the eyeball radius inside the socket, and under the lips this share of the half-mouth behind the contact line. */
const FLOOR_SHARE: number = 0.3 / 12;
const BEHIND_SHARE: number = 2 / 25;

/**
 * Draw the head in sketches from the neck to the vertex. Under the lids and
 * the lips, which are parts of their own, the skin steps back behind them.
 *
 * The skin folds along the border of the jaw, which rises from the throat to the angle of the jaw. A sketch
 * follows it, and the others go over from there to level ones. Level sketches would each cross the fold at another place
 * and draw it in steps.
 *
 * @param lids Openings of the left eye, and in the mirror of the right one where it differs.
 */
export function drawHumanHead(
  { tube, at, steep, landmarks }: IHumanHead, lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening], mouth: IHumanMouth,
): AutoMovieGeometryLoftAssembly.ISketch {
  const height: number = Math.max(
    100,
    landmarks.vertex[1] - landmarks.menton[1],
  );
  const scale: number = height / REF_HEIGHT;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL * scale),
  );
  const step: number = STEP * scale;
  const fine: number = FINE * scale;
  const { from, to } = tube.reach;
  const throat = HUMAN_HEAD_SITES.landmarks.cervical.place;
  const border = HUMAN_HEAD_SITES.landmarks.menton.place;
  // The throat fold and mandibular border have different paths. Make
  // each a row in its own right, with unit station speed on either
  // side. Extending the throat shift alone cuts across the jaw.
  const along = (place: number, turn: number): number => {
    if (place >= LEVEL) return place;
    const jaw = borderHumanJaw(turn);
    const low = jaw.place - throat;
    const high = jaw.border - border;
    if (place <= throat) return place + low * U.smoothstepBetween(from, throat, place);
    if (place >= border) return place + high * U.smoothstepBetween(LEVEL, border, place);
    return place + low + (high - low) * U.smoothstepBetween(throat, border, place);
  };
  const drawn: Pick<IHumanLimbTube, "reach" | "at"> = {
    reach: tube.reach,
    at: (place, turn) => tube.at(along(place, turn), turn),
  };
  const places: number[] = [
    ...placeHumanSketches(drawn, TURNS, step, [from, throat]),
    ...placeHumanSketches(drawn, TURNS, fine, [throat, border]).slice(1),
    ...placeHumanSketches(drawn, TURNS, fine, [border, BROW]).slice(1),
    ...placeHumanSketches(drawn, TURNS, step, [BROW, to - CLOSE]).slice(1),
  ];
  const rows: AutoMovieVector3Tuple[][] = places.map((place) => {
    const bare: AutoMovieVector3Tuple[] = TURNS.map((turn, i) => {
      const [x, y, z] = at(along(place, turn), turn);
      return i === 0 || i === TURNS.length - 1 ? [0, y, z] : [x, y, z];
    });
    const sink = (own: IHumanLidOpening): AutoMovieVector3Tuple[] => bare.map((
      point,
      i,
    ) =>
      (TURNS[i]! > 0 ? sinkUnderLips(sinkUnderLids(point, own, steep), mouth, steep) : point));
    const left: AutoMovieVector3Tuple[] = sink(lids[0]);
    const right: AutoMovieVector3Tuple[] = lids[1] ? sink(lids[1]) : left;
    return [...left, ...right.slice(1, -1).reverse().map((
      [x, y, z],
    ): AutoMovieVector3Tuple => [-x, y, z])];
  });
  // The nonuniform columns cluster around the lips. The neck axis
  // bisects the sagittal diameter regardless of that sampling density.
  const back = rows[0]![0]!;
  const front = rows[0]![TURNS.length - 1]!;
  const start: AutoMovieVector3Tuple = [0, (back[1] + front[1]) / 2, (back[2] + front[2]) / 2];
  return { detail, rows, places, start, end: at(to, 0) };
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
  return [
    x,
    y,
    z - goUnder(way, z - ahead + BEHIND_SHARE * half) - lapHumanSkin(way) * steep(x, y),
  ];
}
