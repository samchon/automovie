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

/**
 * Reference head height (menton to vertex, mm) at which cell and sketch spacings are calibrated,
 * smallest height admitted so a child's scale stays positive, and nominal/clamped finest cell size (mm).
 * ESTIMATE: below 100 mm is smaller than a newborn's head; 1.4 mm finest cell on a 220 mm reference head
 * bounded to [1.0, 1.8] mm resolves cranial seams and facial features across child and adult heads without excess triangles.
 */
const REF_HEIGHT: number = 220;
const MIN_HEIGHT: number = 100;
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
/**
 * Places of the face from the border of the jaw to the brow, and the distance in millimetres of the sketches that cross the lips and the
 * lids. The skin goes under both within 3.5 mm of their rims, so sketches farther apart than a third of that cut the corner and stand
 * before the part. The places are those of the held landmarks of the reds and of the edges of the orbit, with the way under the rims.
 */
const FACE: readonly (readonly [start: number, end: number, finest?: number])[] = [
  [HUMAN_HEAD_SITES.landmarks.menton.place, 1.64],
  [1.64, 1.86, 1.2],
  [1.86, 2],
  [2, 2.15, 1.2],
  [2.15, BROW],
];
/** Place over the border of the jaw from which the sketches are the level sections of the form again. */
const LEVEL: number = 1.9;
/** The last sketch lies this share of a bone before the vertex. */
const CLOSE: number = 0.0006;

/**
 * Under the lids the skin recesses this share of the eyeball radius inside the socket, and under the lips this share of the half-mouth behind the contact line.
 * ESTIMATE: 0.3 / 12 (0.025 of globe radius, ~0.3 mm on a 12 mm globe) plus the 0.4 mm lap buries the head cleanly inside the eye-pocket cut over the globe
 * while keeping the tangential shell extrapolation at the medial canthus safely behind the caruncle floor and ahead of the lid backing wall (a larger share
 * collapses the canthal tangent plane by ~1.56x per mm and opens cavities behind the canthus); two twenty-fifths of the half-mouth buries the lip carrier
 * without touching the oral cavity.
 */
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
    MIN_HEIGHT,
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
    ...FACE.flatMap(([start, end, finest]) =>
      placeHumanSketches(drawn, TURNS, finest === undefined ? fine : Math.min(finest, finest * scale), [start, end]).slice(1)),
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
  // bisects the sagittal diameter regardless of that sampling density,
  // and its height stays at or below the lowest shoulder-side sample so
  // the bottom cap never slopes upward into the second row.
  const back = rows[0]![0]!;
  const front = rows[0]![TURNS.length - 1]!;
  const low: number = Math.min(...rows[0]!.map(([, y]) => y));
  const start: AutoMovieVector3Tuple = [0, low, (back[2] + front[2]) / 2];
  return { detail, rows, places, start, end: at(to, 0) };
}

function sinkUnderLids(
  [x, y, z]: AutoMovieVector3Tuple, { eye, radius, beside, lap, under, shell }: IHumanLidOpening, steep: IHumanHead["steep"],
): AutoMovieVector3Tuple {
  // The skin before the ear lies far behind the outer corner, and the distance to the lids is looked up only before it.
  if (z < eye[2] - 2 * radius) return [x, y, z];
  const [left, up]: [number, number] = [x - eye[0], y - eye[1]];
  const near: number = beside(left, up);
  if (near >= lap) return [x, y, z];
  const floor: number = eye[2] + shell(radius * (1 - FLOOR_SHARE), left, up);
  // The two skins part where the lids go under the head, and the steep way down to the floor begins nearer to them.
  return [x, y, z - goUnder(Math.max(0, 1 - near / under), z - floor) - lapHumanSkin((lap - near) / under) * steep(x, y)];
}

/**
 * Part of the way down to the floor under a part. Starts with zero value through third derivative at `way = 0`
 * so the skin leaves the shared strip gently, and lands with zero slope and curvature at `way = 1` (C² at the rim)
 * so loft splines do not overshoot or invert faces around tight canthi or mouth corners.
 */
function goUnder(way: number, deep: number): number {
  const w2: number = way * way;
  return w2 * w2 * (15 - 24 * way + 10 * w2) * Math.max(0, deep);
}

function sinkUnderLips(
  [x, y, z]: AutoMovieVector3Tuple, { half, beside, lap, under, middle, contact }: IHumanMouth, steep: IHumanHead["steep"],
): AutoMovieVector3Tuple {
  // Gate on lateral span, vertical band, and 2D rim proximity before querying the depth of the face.
  if (x > half + lap) return [x, y, z];
  const side: number = Math.min(1, x / half);
  if (Math.abs(y - middle(side)) > half) return [x, y, z];
  const near: number = beside(x, y);
  if (near >= lap) return [x, y, z];
  const [, ahead] = contact(side);
  if (z < ahead - half) return [x, y, z];
  return [
    x,
    y,
    z - goUnder(Math.max(0, 1 - near / under), z - ahead + BEHIND_SHARE * half) - lapHumanSkin((lap - near) / under) * steep(x, y),
  ];
}
