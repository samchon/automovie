import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";
import { lapHumanSkin } from "../limb/lapHumanSkin";
import { placeHumanSketches } from "../limb/placeHumanSketches";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";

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
/** Sagitta of a one millimetre chord at the minimum neck radius, reserved for error between successive search samples. */
const SAGITTA: number = 4 - Math.sqrt(16 - 0.25);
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
  { tube, jaw, at, steep, steepAt, landmarks }: IHumanHead, lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening], mouth: IHumanMouth,
  accuracyMm: number = 1000 * HUMAN_SKIN_ACCURACY,
): IHumanSkinSketch {
  const neckMiss = Math.min(accuracyMm, 1000 * HUMAN_SKIN_ACCURACY) - SAGITTA;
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
  // Both spacing and drawing follow the same two folds. Their
  // offsets depend on the bearing alone. Only the fraction between
  // them changes along a column, and it is shared by the whole row.
  const offsets = new Map(TURNS.map((turn) => {
    const folds = jaw(turn);
    return [turn, { low: folds.place - throat, high: folds.border - border }] as const;
  }));
  let station: number | undefined;
  let share = 0;
  const along = (place: number, turn: number): number => {
    if (place >= LEVEL) return place;
    const { low, high } = offsets.get(turn)!;
    if (place !== station) {
      station = place;
      share = place <= throat ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(from, throat, place)
        : place >= border ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(LEVEL, border, place)
        : AutoMovieGeometryUnitStepOperations.smoothstepBetween(throat, border, place);
    }
    if (place <= throat) return place + low * share;
    if (place >= border) return place + high * share;
    return place + low + (high - low) * share;
  };
  // The neck can bend sharply within one coarse step. Keep the
  // posterior samples at every search step, including those whose
  // front was not needed. Read the fitted skin only for emitted rows.
  const places: number[] = [];
  const pending: { place: number; back: AutoMovieVector3Tuple[] }[] = [];
  const drawn: Pick<IHumanLimbTube, "reach" | "at"> = {
    reach: tube.reach,
    at: (place, turn) => tube.at(along(place, turn), turn),
  };
  let last: AutoMovieVector3Tuple[] | undefined;
  const rows: AutoMovieVector3Tuple[][] = [];
  const emit = (place: number, section?: AutoMovieVector3Tuple[]) => {
    const last = TURNS.length - 1;
    const row = new Array<AutoMovieVector3Tuple>(2 * last);
    for (let i = 0; i <= last; ++i) {
      const turn = TURNS[i]!;
      const level = along(place, turn);
      const point = at(level, turn, section?.[i]);
      const bare: AutoMovieVector3Tuple = i === 0 || i === last ? [0, point[1], point[2]] : point;
      // The point already has its place on the head. Both lids and the
      // lips use the same local tangent, only where the skin overlaps.
      let slope: number | undefined;
      const read = (): number => {
        slope ??= steepAt?.(level, turn, bare) ?? steep(bare[0], bare[1]);
        return slope;
      };
      const sink = (own: IHumanLidOpening): AutoMovieVector3Tuple =>
        sinkUnderLips(sinkUnderLids(bare, own, read), mouth, read);
      const left = turn > 0 ? sink(lids[0]) : bare;
      row[i] = left;
      if (i !== 0 && i !== last) {
        const right = lids[1] && turn > 0 ? sink(lids[1]) : left;
        row[2 * last - i] = [-right[0], right[1], right[2]];
      }
    }
    rows.push(row);
  };
  const keep = (place: number, ring: AutoMovieVector3Tuple[]) => {
    if (ring === last) return;
    last = ring;
    const begin = places.length;
    if (place <= border) {
      pending.push({ place, back: ring.slice(0, backCount) });
      refineNeck(pending, 0, pending.length - 1, places, neckMiss);
      pending.splice(0, pending.length - 1);
    }
    for (let i = begin; i < places.length; ++i) emit(places[i]!);
    emit(place, ring);
    places.push(place);
  };
  const backCount = TURNS.findIndex((turn) => turn > 0);
  const inspect = (place: number, point: (column: number) => AutoMovieVector3Tuple) => {
    const back: AutoMovieVector3Tuple[] = [];
    for (let i = 0; i < backCount; ++i) back.push(point(i));
    pending.push({ place, back });
  };
  const span = (a: number, b: number, spacing: number) => {
    placeHumanSketches(drawn, TURNS, spacing, [a, b], keep, last, true, b <= border ? inspect : undefined);
  };
  span(from, throat, step);
  span(throat, border, fine);
  for (const [start, end, finest] of FACE)
    span(start, end, finest === undefined ? fine : Math.min(finest, finest * scale));
  span(BROW, to - CLOSE, step);
  // The nonuniform columns cluster around the lips. The neck axis
  // bisects the sagittal diameter regardless of that sampling density,
  // and its height stays at or below the lowest shoulder-side sample so
  // the bottom cap never slopes upward into the second row.
  const back = rows[0]![0]!;
  const front = rows[0]![TURNS.length - 1]!;
  const low: number = Math.min(...rows[0]!.map(([, y]) => y));
  const start: AutoMovieVector3Tuple = [0, low, (back[2] + front[2]) / 2];
  return { detail, rows, places, bearings: TURNS, start, end: at(to, 0) };
}

/**
 * Insert the largest observed departure from a posterior chord, then
 * test the remaining spans against the sketch allowance. Reuse
 * stations already sampled by the spacing search. This bounds the
 * observed departure only. The final skin and join are checked
 * separately. A straight meridian needs no extra rows.
 */
function refineNeck(
  samples: readonly { place: number; back: AutoMovieVector3Tuple[] }[],
  first: number,
  last: number,
  places: number[],
  allowance: number,
): void {
  if (last - first < 2) return;
  const lower = samples[first]!.back;
  const upper = samples[last]!.back;
  let worst = allowance * allowance;
  let split = first;
  for (const [j, a] of lower.entries()) {
    const chord = AutoMovieGeometrySolidVector.sub(upper[j]!, a);
    const square = AutoMovieGeometrySolidVector.dot(chord, chord);
    for (let i = first + 1; i < last; ++i) {
      const delta = AutoMovieGeometrySolidVector.sub(samples[i]!.back[j]!, a);
      const along = AutoMovieGeometrySolidVector.dot(delta, chord);
      const t = square > 0 ? Math.max(0, Math.min(1, along / square)) : 0;
      const error = AutoMovieGeometrySolidVector.dot(delta, delta) - t * (2 * along - t * square);
      if (error > worst) {
        worst = error;
        split = i;
      }
    }
  }
  if (split === first) return;
  refineNeck(samples, first, split, places, allowance);
  places.push(samples[split]!.place);
  refineNeck(samples, split, last, places, allowance);
}

function sinkUnderLids(
  point: AutoMovieVector3Tuple, { eye, radius, beside, lap, under, shell }: IHumanLidOpening, steep: () => number,
): AutoMovieVector3Tuple {
  // The skin before the ear lies far behind the outer corner, and the distance to the lids is looked up only before it.
  const z = point[2];
  if (z < eye[2] - 2 * radius) return point;
  const x = point[0];
  const y = point[1];
  const left = x - eye[0];
  const up = y - eye[1];
  if (beside.outside?.(left, up, lap)) return point;
  const near: number = beside(left, up);
  if (near >= lap) return point;
  const overlap: number = lapHumanSkin((lap - near) / under) * steep();
  if (near >= under) return [x, y, z - overlap];
  const floor: number = eye[2] + shell(radius * (1 - FLOOR_SHARE), left, up);
  const way: number = 1 - near / under;
  const descent: number = goUnder(way, z - floor);
  if (floor >= eye[2]) return [x, y, z - descent - overlap];
  // Past the equator the tangent extension can put the floor far
  // behind the eye. Delay that descent to keep the adjacent loft
  // span from swinging out through the common strip. Over one radius
  // blend the quartic onset into w^5 (21 - 35w + 15w²). Their
  // difference is 15 w^4 (1 - w)^3. Both land flat at the same rim.
  const past: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, radius, eye[2] - floor);
  const t: number = 1 - way;
  const square: number = way * way;
  const delay: number = 15 * square * square * t * t * t * past * Math.max(0, z - floor);
  return [x, y, z - (descent - delay) - overlap];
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
  point: AutoMovieVector3Tuple, { half, beside, lap, under, middle, contact }: IHumanMouth, steep: () => number,
): AutoMovieVector3Tuple {
  // Gate on lateral span, vertical band, and 2D rim proximity before querying the depth of the face.
  const x = point[0];
  const y = point[1];
  const z = point[2];
  if (x > half + lap) return point;
  const side: number = Math.min(1, x / half);
  if (Math.abs(y - middle(side)) > half) return point;
  const near: number = beside(x, y);
  if (near >= lap) return point;
  const ahead = contact(side)[1];
  if (z < ahead - half) return point;
  return [
    x,
    y,
    z - goUnder(Math.max(0, 1 - near / under), z - ahead + BEHIND_SHARE * half) - lapHumanSkin((lap - near) / under) * steep(),
  ];
}
