import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Lay the hairs that stand clear of a cut onto its surface.
 *
 * A comb leaves a few hairs of the crown well outside all others. Alone they are not
 * seen, but a card of many hairs that follows one of them hangs in the air, and one that
 * passes through the surface shows as a blade. So the surface is measured first: in
 * every direction out of the head, below its middle out of its axis, the distance that
 * nine of ten hairs stay within. A hair beyond it comes back to `CLOSE` over it, and a
 * single one to `LOOSE`. Hair gathered to a tie has an outside of its own and stays.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0),
 *   `supported_shaft`: every card lies at the height of its layer over one surface. The
 *   source takes the surface from a scan, and here the cut gives it.
 *
 * @param strands Hair of the cut.
 * @param shell Skin the hair stays outside.
 * @param centre Middle of the head, figure metres.
 */
export function settleHumanHairCoat(
  strands: IHumanHairStrands, shell: IHumanHairShell, centre: AutoMovieVector3Tuple,
): IHumanHairStrands {
  const { count, points, locks }: IHumanHairStrands = strands;
  if (locks === undefined) return strands;
  const positions: Float64Array = strands.positions.slice();
  const cells: Map<number, Uint32Array> = new Map();
  for (let hair: number = 0; hair < count; ++hair) {
    if (locks.tied[hair] === 1) continue;
    for (let k: number = 1; k < points; ++k) {
      const b: number = 3 * (points * hair + k);
      const a: number = b - 3;
      const parts: number = Math.ceil(Math.hypot(
        positions[b]! - positions[a]!, positions[b + 1]! - positions[a + 1]!, positions[b + 2]! - positions[a + 2]!,
      ) / CELL);
      for (let part: number = 0; part < parts; ++part) {
        const t: number = (part + 0.5) / parts;
        const [x, y, z]: number[] = [0, 1, 2].map((axis: number): number =>
          positions[a + axis]! + t * (positions[b + axis]! - positions[a + axis]!) - centre[axis]!);
        const bin: number = Math.min(
          BINS - 1,
          Math.floor(reach(x!, y!, z!) / BIN),
        );
        around(x!, y!, z!, CELL, (cell: number): void => {
          let counts: Uint32Array | undefined = cells.get(cell);
          if (counts === undefined)
            cells.set(cell, counts = new Uint32Array(BINS));
          ++counts[bin]!;
        });
      }
    }
  }
  const surface: Map<number, number> = new Map([...cells].map((
    [cell, counts],
  ): [number, number] => {
    const most: number = WITHIN * counts.reduce((
      sum: number,
      value: number,
    ): number => sum + value, 0);
    let bin: number = 0;
    for (let sum: number = counts[0]!; sum < most; sum += counts[bin]!) ++bin;
    return [cell, (bin + 1) * BIN];
  }));

  const point: Float64Array = new Float64Array(3);
  for (let hair: number = 0; hair < count; ++hair) {
    if (locks.tied[hair] === 1) continue;
    const room: number = locks.singles[hair] === 1 ? LOOSE : CLOSE;
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      for (let axis: number = 0; axis < 3; ++axis)
        point[axis] = positions[at +
        axis]! - centre[axis]!;
      const [x, y, z]: number[] = [point[0]!, point[1]!, point[2]!];
      let sum: number = 0;
      let seen: number = 0;
      // The mean of nine places half a cell apart runs on from cell to cell.
      around(x!, y!, z!, CELL / 2, (cell: number): void => {
        const height: number | undefined = surface.get(cell);
        if (height === undefined) return;
        sum += height;
        ++seen;
      });
      const far: number = reach(x!, y!, z!);
      const over: number = seen === 0 ? 0 : far - sum / seen;
      if (over <= 0) continue;
      const share: number = (far - over +
        room * (1 -
        Math.exp(-over / room))) /
        far;
      point[0] = share * x!;
      if (y! > 0) point[1] = share * y!;
      point[2] = share * z!;
      shell.clear(point, 0, 0.0028);
      for (let axis: number = 0; axis < 3; ++axis)
        positions[at +
        axis] = point[axis]! + centre[axis]!;
    }
  }
  return { ...strands, positions };
}

/** Distance from the middle of the head, below it from its axis. */
function reach(x: number, y: number, z: number): number {
  return Math.hypot(x, Math.max(0, y), z);
}

/** Visit the cells of the nine places around a direction, `step` metres apart on a head. */
function around(
  x: number,
  y: number,
  z: number,
  step: number,
  visit: (cell: number) => void,
): void {
  const turn: number = Math.atan2(z, x);
  const down: number = y > 0
    ? HEAD * Math.atan2(Math.hypot(x, z), y)
    : HEAD * Math.PI / 2 - y;
  for (let i: number = -1; i <= 1; ++i) {
    const row: number = Math.max(0, Math.floor((down + i * step) / CELL));
    // A row has as many cells as fit around the head there.
    const girth: number = HEAD *
      Math.sin(Math.min(Math.PI / 2, (row + 0.5) * CELL / HEAD));
    const cells: number = Math.max(1, Math.round(2 * Math.PI * girth / CELL));
    for (let j: number = -1; j <= 1; ++j) {
      const column: number = Math.floor(
        (turn + j * step / girth) / (2 * Math.PI) * cells,
      );
      visit(ROW * row + ((column % cells) + cells) % cells);
    }
  }
}

/** Share of the hair in a direction that lies within its surface. */
const WITHIN: number = 0.9;

/** ESTIMATE: farthest that hair in a lock stays over the surface, metres. */
const CLOSE: number = 0.001;

/** ESTIMATE: farthest that a single hair does, metres. */
const LOOSE: number = 0.003;

/** Radius on which directions are told apart, about that of a head, metres. */
const HEAD: number = 0.1;

/** Edge of a cell of directions, metres on that radius. */
const CELL: number = 0.008;

/** Step of the distances that are counted, metres. */
const BIN: number = 0.001;

/** Counted distances, up to 40 centimetres. */
const BINS: number = 400;

/** More cells than any row holds. */
const ROW: number = 4096;
