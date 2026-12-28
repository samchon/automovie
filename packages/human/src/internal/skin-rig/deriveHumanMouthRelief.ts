import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { readHumanMouthWall } from "./readHumanMouthWall";

/**
 * Sample one jaw's teeth, lip and, over the upper jaw, palate as the relief of a
 * plane.
 *
 * Each corner holds the greatest height within half a step of it, so an edge
 * thinner than a step keeps its height. The palate is level across the mouth and
 * runs straight between the ridge behind the upper incisors and the sections of
 * the mouth's lining, whose roof the drawn lining follows.
 *
 * A place where the tongue rests is open: each cell that holds a resting point
 * comes down to that point. The points rest against the teeth, and a sampled
 * wall would otherwise reach over them.
 *
 * A jaw without teeth has its lip and its palate alone.
 *
 * @param input The mouth, the jaw, the plane's height in millimetres, the
 *   tongue's points at rest in metres, and the placement of a world point and of
 *   a world direction in the frame of the floor.
 */
export function deriveHumanMouthRelief(input: {
  readonly mouth: Parameters<typeof readHumanMouthWall>[0] & Pick<IAutoMovieHumanOralAnatomy, "cavity" | "ridge">;
  readonly jaw: IAutoMovieHumanToothPlacement["jaw"];
  readonly plane: number;
  readonly resting: readonly AutoMovieVector3Tuple[];
  readonly place: (point: AutoMovieVector3Tuple) => IAutoMovieVector3;
  readonly turn: (direction: AutoMovieVector3Tuple) => IAutoMovieVector3;
}): IAutoMovieSkinFloor.IRelief {
  const { mouth, jaw, plane, resting, place, turn } = input;
  const side: 1 | -1 = jaw === "lower" ? 1 : -1;
  const wall: ReturnType<typeof readHumanMouthWall> = readHumanMouthWall(
    mouth,
    jaw,
  );
  const teeth: readonly IAutoMovieHumanToothPlacement[] = mouth.teeth.filter(
    (tooth) => tooth.jaw === jaw,
  );
  const necks: number = teeth.length === 0
    ? mouth.ridge[0]
    : Math.max(...teeth.map(({ neck }) => neck[0]));
  const roof: readonly (readonly [x: number, y: number])[] = [
    mouth.ridge,
    ...mouth.cavity.map(({ x, y, up }) => [x, y + up] as const),
  ];
  const border: readonly AutoMovieVector3Tuple[] | undefined =
    mouth.vermilion?.[jaw];
  let front: number = mouth.front;
  let lipMinX: number = mouth.front;
  if (border !== undefined) {
    for (let i: number = 0; i < border.length; ++i) {
      const bx: number = border[i]![0];
      if (bx > front) front = bx;
      if (bx < lipMinX) lipMinX = bx;
    }
  }

  const back: number = jaw === "upper" || teeth.length === 0
    ? Math.min(...mouth.cavity.map(({ x }) => x))
    : Math.min(...teeth.map(({ neck, crown }) => neck[0] - crown.width)) - 2 * STEP;
  const mouthWidth: number = mouth.width;
  const half: number = Math.max(mouthWidth, ...teeth.map(({ neck, crown }) => Math.abs(neck[2]) + crown.depth)) +
    2 * STEP;
  const columns: number = Math.ceil((front - back) / STEP) + 3;
  const rows: number = 2 * Math.ceil(half / STEP) + 1;
  // Rows follow the normal crossed with +X: to the person's left over the floor.
  const start: number = (side * (rows - 1) * STEP) / 2;

  // Build exact conservative 2D (x, z) bounding boxes for the lip and every
  // non-missing crown so empty palate/pharynx/cheek grid points skip `wall(x, z)`.
  const boxes: [minX: number, maxX: number, minZ: number, maxZ: number][] = [
    [
      lipMinX - HUMAN_MOUTH_PRIOR_LIP_THICKNESS - BOX_EPS,
      front + BOX_EPS,
      -mouthWidth - BOX_EPS,
      mouthWidth + BOX_EPS,
    ],
  ];
  for (let i: number = 0; i < teeth.length; ++i) {
    const tooth: IAutoMovieHumanToothPlacement = teeth[i]!;
    if (tooth.crown.missing) continue;
    const hw: number = tooth.crown.width / 2;
    const hd: number = tooth.crown.depth / 2;
    const a0: number = tooth.along[0];
    const a2: number = tooth.along[2];
    const o0: number = tooth.out[0];
    const o2: number = tooth.out[2];
    const det: number = Math.abs(a0 * o2 - a2 * o0);
    if (det > 1e-9) {
      const maxDx: number = (Math.abs(o2) * hw + Math.abs(a2) * hd) / det + BOX_EPS;
      const maxDz: number = (Math.abs(o0) * hw + Math.abs(a0) * hd) / det + BOX_EPS;
      boxes.push([
        tooth.neck[0] - maxDx,
        tooth.neck[0] + maxDx,
        tooth.neck[2] - maxDz,
        tooth.neck[2] + maxDz,
      ]);
    } else {
      boxes.push([-Infinity, Infinity, -Infinity, Infinity]);
    }
  }

  // Evaluate on the deduplicated fine grid (shared half-step boundaries between
  // adjacent coarse cells), precomputing the z-independent upper palate roof once.
  const fineStride: number = 2 * SAMPLES;
  const fineStep: number = STEP / fineStride;
  const fineCols: number = (columns - 1) * fineStride + fineStride + 1;
  const fineRows: number = (rows - 1) * fineStride + fineStride + 1;
  const xs: Float64Array = new Float64Array(fineCols);
  const coverByX: Float64Array = new Float64Array(fineCols);
  for (let fx: number = 0; fx < fineCols; ++fx) {
    const x: number = back + (fx - SAMPLES) * fineStep;
    xs[fx] = x;
    if (jaw === "upper" && x <= necks) {
      const h: number = side * (readRoof(roof, x) - plane);
      if (h > 0) coverByX[fx] = h;
    }
  }

  // Convert each box's x-range to inclusive fine-column indices once.
  const boxCount: number = boxes.length;
  const boxFxLo: Int32Array = new Int32Array(boxCount);
  const boxFxHi: Int32Array = new Int32Array(boxCount);
  const boxMinZ: Float64Array = new Float64Array(boxCount);
  const boxMaxZ: Float64Array = new Float64Array(boxCount);
  for (let b: number = 0; b < boxCount; ++b) {
    const [minX, maxX, minZ, maxZ] = boxes[b]!;
    boxMinZ[b] = minZ;
    boxMaxZ[b] = maxZ;
    const lo: number = Math.max(
      0,
      Math.ceil((minX - back) / fineStep) + SAMPLES,
    );
    const hi: number = Math.min(
      fineCols - 1,
      Math.floor((maxX - back) / fineStep) + SAMPLES,
    );
    boxFxLo[b] = lo;
    boxFxHi[b] = hi;
  }

  const heights: number[] = new Array<number>(rows * columns).fill(0);
  const fineRow: Float64Array = new Float64Array(fineCols);
  const activeMark: Uint32Array = new Uint32Array(fineCols);
  const rowColMax: Float64Array = new Float64Array(columns);
  let rowStamp: number = 0;

  for (let fr: number = 0; fr < fineRows; ++fr) {
    const z: number = start - side * (fr - SAMPLES) * fineStep;
    fineRow.set(coverByX);
    if (rowStamp === 0xffffffff) {
      activeMark.fill(0);
      rowStamp = 0;
    }
    ++rowStamp;
    for (let b: number = 0; b < boxCount; ++b) {
      if (z < boxMinZ[b]! || z > boxMaxZ[b]!) continue;
      const lo: number = boxFxLo[b]!;
      const hi: number = boxFxHi[b]!;
      for (let fx: number = lo; fx <= hi; ++fx) {
        if (activeMark[fx] === rowStamp) continue;
        activeMark[fx] = rowStamp;
        const stands: number | null = wall(xs[fx]!, z);
        if (stands !== null) {
          const h: number = side * (stands - plane);
          if (h > fineRow[fx]!) fineRow[fx] = h;
        }
      }
    }
    // Horizontal 7-sample window max for every coarse column.
    for (let c: number = 0; c < columns; ++c) {
      const base: number = c * fineStride;
      let most: number = fineRow[base]!;
      for (let d: number = 1; d <= fineStride; ++d) {
        const val: number = fineRow[base + d]!;
        if (val > most) most = val;
      }
      rowColMax[c] = most;
    }
    // Fold into every coarse row whose vertical window includes `fr`.
    const rMin: number = Math.max(0, Math.ceil((fr - fineStride) / fineStride));
    const rMax: number = Math.min(rows - 1, Math.floor(fr / fineStride));
    for (let r: number = rMin; r <= rMax; ++r) {
      const rOff: number = r * columns;
      for (let c: number = 0; c < columns; ++c) {
        const val: number = rowColMax[c]!;
        if (val > heights[rOff + c]!) heights[rOff + c] = val;
      }
    }
  }
  for (let i: number = 0; i < heights.length; ++i) heights[i] = heights[i]! / 1000;

  for (const [x, y, z] of resting) {
    const c: number = Math.floor((1000 * x - back) / STEP);
    const r: number = Math.floor((side * (start - 1000 * z)) / STEP);
    if (c < 0 || r < 0 || c > columns - 2 || r > rows - 2) continue;
    const room: number = Math.max(0, side * (y - plane / 1000));
    for (const at of [0, 1, columns, columns + 1])
      heights[columns * r +
        c +
        at] =
        Math.min(heights[columns * r + c + at]!, room);
  }
  return {
    corner: place([back / 1000, plane / 1000, start / 1000]),
    along: turn([1, 0, 0]),
    step: STEP / 1000,
    columns,
    heights,
  };
}

/** Height of the roof at a forward place. Its ends hold beyond them. */
function readRoof(
  roof: readonly (readonly [x: number, y: number])[],
  x: number,
): number {
  let k: number = 0;
  while (k + 2 < roof.length && roof[k + 1]![0] > x) ++k;
  const [ahead, behind] = [roof[k]!, roof[k + 1]!];
  const t: number = Math.max(
    0,
    Math.min(1, (ahead[0] - x) / (ahead[0] - behind[0])),
  );
  return ahead[1] + t * (behind[1] - ahead[1]);
}

/** Distance between two corners, millimetres. */
const STEP: number = 1.5;

/** Samples from a corner to half a step on either side. */
const SAMPLES: number = 3;

/** Small safety margin (mm) on conservative wall/crown bounding boxes so boundary samples are never culled. */
const BOX_EPS: number = 1e-6;
