import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { sphereSeparationGrid } from "../shape-separation/sphereSeparationGrid";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { belowTriangles } from "./belowTriangles";
import { insideTriangles } from "./insideTriangles";

/**
 * Whether a part of one surface lies in the volume of the other, for two whose surfaces do not
 * cut each other. One point of each connected part tells it for the whole part.
 */
export function holdsSurface(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  work: ISurfaceGapWorkspace,
): boolean {
  if (a.holds === "nothing" && b.holds === "nothing") return false;
  const { relative: m, placed, translationErrors } = work;
  // If the measured clearance excludes the accumulated frame error,
  // rounding a seed cannot change which side of the wall it lies on.
  const span = a.reach + b.reach + Math.abs(m[9]!) + Math.abs(m[10]!) + Math.abs(m[11]!) +
    Math.abs(a.centre[0]!) + Math.abs(a.centre[1]!) + Math.abs(a.centre[2]!) +
    Math.abs(b.centre[0]!) + Math.abs(b.centre[1]!) + Math.abs(b.centre[2]!);
  const uncertain = Math.min(work.best.distance, work.limit) <= 64 * (Number.EPSILON * span + Number.MIN_VALUE);
  if (b.holds !== "nothing")
    for (let at: number = 0; at < a.seeds.length; at += 3) {
      if (uncertain && b.holds === "volume") {
        if (insidePlaced(b, a.seeds, at, 1)) return true;
        continue;
      }
      const x: number = a.seeds[at]! -
        m[9]!, y: number = a.seeds[at +
        1]! -
        m[10]!, z: number = a.seeds[at +
        2]! -
        m[11]!;
      if (
        holds(b, m[0]! * x + m[3]! * y + m[6]! * z, m[1]! * x + m[4]! * y + m[7]! * z, m[2]! * x + m[5]! * y + m[8]! * z)
      )
        return true;
    }
  if (a.holds !== "nothing")
    for (let at: number = 0; at < b.seeds.length; at += 3) {
      if (uncertain && a.holds === "volume") {
        if (insidePlaced(a, b.seeds, at, 0)) return true;
        continue;
      }
      const x: number = b.seeds[at]!, y: number = b.seeds[at +
        1]!, z: number = b.seeds[at +
        2]!;
      if (
        holds(a, m[0]! * x + m[1]! * y + m[2]! * z + m[9]!, m[3]! * x + m[4]! * y + m[5]! * z + m[10]!, m[6]! * x + m[7]! * y + m[8]! * z + m[11]!)
      )
        return true;
    }
  return false;

  // Solve for the seed in the placed mesh basis on a common dyadic
  // grid. Only the tree bounds use the rounded coordinates.
  function insidePlaced(body: ISurfaceGapBody, seeds: Float64Array, at: number, side: 0 | 1): boolean {
    const { grid } = sphereSeparationGrid(
      placed, 7 * side, placed, 7 * (1 - side), ZERO, 0, seeds, at, 0, 0, false,
      undefined, undefined, BASIS, translationErrors[side], translationErrors[1 - side],
      work.triangles[side]!.turns, work.triangles[1 - side]!.turns,
    );
    const from = grid.length - 9;
    for (let i = from; i < grid.length; ++i) grid[i] = grid[i]! - grid[3 + (i - from) % 3]!;
    for (let i = 0; i < 3; ++i) grid[6 + i] = grid[6 + i]! - grid[3 + i]!;
    const divisor = det(from, from + 3, from + 6);
    const seed = [det(6, from + 3, from + 6), det(from, 6, from + 6), det(from, from + 3, 6), divisor];
    return insideTriangles(body, coordinate(seed[0]!), coordinate(seed[1]!), coordinate(seed[2]!), seed);

    function det(i: number, j: number, k: number): bigint {
      return grid[i]! * (grid[j + 1]! * grid[k + 2]! - grid[j + 2]! * grid[k + 1]!) +
        grid[i + 1]! * (grid[j + 2]! * grid[k]! - grid[j]! * grid[k + 2]!) +
        grid[i + 2]! * (grid[j]! * grid[k + 1]! - grid[j + 1]! * grid[k]!);
    }
    function coordinate(value: bigint): number {
      const size = roundDyadicQuotient(
        { significand: value < 0n ? -value : value, exponent: 0 },
        { significand: divisor, exponent: 0 },
      );
      return value < 0n ? -size : size;
    }
  }
}

const ZERO = new Float64Array(3);
const BASIS = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

function holds(
  body: ISurfaceGapBody,
  x: number,
  y: number,
  z: number,
): boolean {
  return body.holds === "ground"
    ? belowTriangles(body, x, y, z)
    : insideTriangles(body, x, y, z);
}
