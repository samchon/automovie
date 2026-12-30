import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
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
import { prepareHumanHeadSections } from "./prepareHumanHeadSections";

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
const AXES: readonly number[] = Array.from(new Set([
  -90, -45, 0, 15, 30, 45, 60, 67.5, 75, 90,
  ...Object.values(HUMAN_HEAD_SITES.landmarks).map(({ direction }) =>
    direction > 180 ? direction - 360 : direction),
])).sort((a, b) => a - b);
const TURNS: readonly number[] = AXES.flatMap((turn, i) => {
  if (i === 0) return [turn];
  const start = AXES[i - 1]!;
  const step = turn <= 30 ? 6 : turn <= 45 ? 3 : turn <= 67.5 ? 1.5 : 0.75;
  const n = Math.ceil((turn - start) / step);
  return Array.from({ length: n }, (_, j) => j + 1 === n ? turn : start + (turn - start) * (j + 1) / n);
});
// Retain the jaw supports as well as the posterior meridians and
// the quarter turns of the throat. Both sides take the same split.
const { jawMiddle, jawFront } = HUMAN_HEAD_SITES.landmarks;
const NECK = TURNS.flatMap((turn, i) =>
  turn <= 30 || turn % 15 === 0 || turn === jawMiddle.direction || turn === jawFront.direction ? [i] : []);
const COLUMNS = Array.from({ length: 2 * (TURNS.length - 1) }, (_, i) => i);
/** Distances of the sketches at the reference head height: on the neck, over the face from the border of the jaw to the brow, and over the vault. */
const STEP: number = 6;
const FINE: number = 2.4;
/** Sagitta of a one millimetre chord at the minimum neck radius, reserved for error between successive search samples. */
const NECK_MISS: number = 1000 * HUMAN_SKIN_ACCURACY - (4 - Math.sqrt(16 - 0.25));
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
): IHumanSkinSketch {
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
  const border = HUMAN_HEAD_SITES.landmarks.menton.place;
  const { levels, along } = prepareHumanHeadSections(from, jaw, TURNS);
  // Measure spacing and neck curvature on the fitted meridians.
  // The jaw and throat can turn even where the source tube is straight.
  // Reuse the fitted points when the search retains a section.
  const places: number[] = [];
  const pending: { place: number; back: AutoMovieVector3Tuple[] }[] = [];
  const drawn: Pick<IHumanLimbTube, "reach" | "at"> = {
    reach: tube.reach,
    at: (place, turn) => at(along(place, turn), turn),
  };
  let last: AutoMovieVector3Tuple[] | undefined;
  const rows: AutoMovieVector3Tuple[][] = [];
  const project = (place: number, section?: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => {
    const last = TURNS.length - 1;
    const row = new Array<AutoMovieVector3Tuple>(2 * last);
    // Both lids and the lips use the same tangent at a point. Keep
    // one lazy reader for the row and reset it on each meridian.
    let level: number;
    let turn: number;
    let bare: AutoMovieVector3Tuple;
    let slope: number | undefined;
    const read = (): number => slope ??= steepAt?.(level, turn, bare) ?? steep(bare[0], bare[1]);
    const lid = (own: IHumanLidOpening): AutoMovieVector3Tuple =>
      sinkUnderLids(bare, own, read);
    for (let i = 0; i <= last; ++i) {
      turn = TURNS[i]!;
      level = along(place, turn);
      const point = section?.[i] ?? at(level, turn);
      bare = i === 0 || i === last ? [0, point[1], point[2]] : point;
      slope = undefined;
      const cheek = turn > 0 ? lid(lids[0]) : bare;
      const left = turn > 0 ? sinkUnderLips(cheek, mouth, read) : bare;
      row[i] = left;
      if (i !== 0 && i !== last) {
        // Outside both lids the same cheek meets the same mouth.
        const other = lids[1] && turn > 0 ? lid(lids[1]) : cheek;
        const right = other === cheek ? left : sinkUnderLips(other, mouth, read);
        row[2 * last - i] = [-right[0], right[1], right[2]];
      }
    }
    return row;
  };
  const emit = (place: number, section?: AutoMovieVector3Tuple[]) => {
    rows.push(project(place, section));
    places.push(place);
  };
  const keep = (place: number, ring: AutoMovieVector3Tuple[]) => {
    if (ring === last) return;
    last = ring;
    if (place <= border) {
      pending.push({ place, back: ring });
      refineNeck(pending, 0, pending.length - 1, emit);
      pending.splice(0, pending.length - 1);
    }
    emit(place, ring);
  };
  const inspect = (place: number, point: (column: number) => AutoMovieVector3Tuple) => {
    const back: AutoMovieVector3Tuple[] = [];
    for (const i of NECK) back[i] = point(i);
    pending.push({ place, back });
  };
  const span = (a: number, b: number, spacing: number) => {
    placeHumanSketches(drawn, TURNS, spacing, [a, b], keep, last, true, b <= border ? inspect : undefined);
  };
  // A recess can descend and rise between two short chords of the
  // unfitted cheek. Search the projected sections in order, including
  // the right canthus when only that eye has been edited. Keep the
  // bare endpoint for the next span outside the opening.
  const openingSpan = (a: number, b: number) => {
    let station = a;
    let ring = rows.at(-1)!;
    const carrier: Pick<IHumanLimbTube, "reach" | "at"> = {
      reach: tube.reach,
      at: (place, column) => {
        if (place !== station) {
          station = place;
          const bare = TURNS.map((turn) => drawn.at(place, turn));
          ring = project(place, bare);
          if (place === b) last = bare;
        }
        return ring[column]!;
      },
    };
    placeHumanSketches(carrier, COLUMNS, Math.min(1.2, 1.2 * scale), [a, b], (place, row) => {
      if (place === a) return;
      places.push(place);
      rows.push(row);
    }, ring);
  };
  // The lid and lip carriers descend in about 3.5 mm. Keep three
  // intervals across the transition and retain every guide exactly.
  const { cervical, sublabiale, subnasale, orbitale, supraorbitale, frontotemporale } = HUMAN_HEAD_SITES.landmarks;
  for (let i = 1; i < levels.length; ++i) {
    const a = levels[i - 1]!;
    const b = levels[i]!;
    const opening = (a >= sublabiale.place && b <= subnasale.place) ||
      (a >= orbitale.place && b <= supraorbitale.place);
    const spacing = b <= cervical.place || a >= frontotemporale.place ? step : fine;
    if (opening) openingSpan(a, b);
    else span(a, b, spacing);
  }
  span(levels.at(-1)!, to - CLOSE, step);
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
 * Insert the largest observed departure from a neck chord, then
 * test the remaining spans against the sketch allowance. Reuse
 * stations already sampled by the spacing search. This bounds the
 * observed departure only. The final skin and join are checked
 * separately. A straight meridian needs no extra rows.
 */
function refineNeck(
  samples: readonly { place: number; back: AutoMovieVector3Tuple[] }[],
  first: number,
  last: number,
  emit: (place: number, back: AutoMovieVector3Tuple[]) => void,
): void {
  if (last - first < 2) return;
  const lower = samples[first]!.back;
  const upper = samples[last]!.back;
  let worst = NECK_MISS * NECK_MISS;
  let split = first;
  for (const j of NECK) {
    const a = lower[j]!;
    const b = upper[j]!;
    const x = b[0] - a[0];
    const y = b[1] - a[1];
    const z = b[2] - a[2];
    const square = x * x + y * y + z * z;
    for (let i = first + 1; i < last; ++i) {
      const point = samples[i]!.back[j]!;
      const dx = point[0] - a[0];
      const dy = point[1] - a[1];
      const dz = point[2] - a[2];
      const along = dx * x + dy * y + dz * z;
      const t = square > 0 ? Math.max(0, Math.min(1, along / square)) : 0;
      const error = dx * dx + dy * dy + dz * dz - t * (2 * along - t * square);
      if (error > worst) {
        worst = error;
        split = i;
      }
    }
  }
  if (split === first) return;
  refineNeck(samples, first, split, emit);
  const { place, back } = samples[split]!;
  emit(place, back);
  refineNeck(samples, split, last, emit);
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
  const past: number = U.smoothstepBetween(0, radius, eye[2] - floor);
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
  // The authored height envelope covers the half-mouth from side 0
  // to 1. Compare differences in the same units as the curve test.
  const range = middle.range;
  if (range && x >= 0 && (range[0] - y > half || y - range[1] > half)) return point;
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
