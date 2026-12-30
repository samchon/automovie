import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairBody } from "./IHumanHairBody";

/**
 * Tabulate the body under the head for hair that reaches it.
 *
 * Two maps over height and breadth hold the front and the back surface, and one
 * over depth and breadth the top. Hair that lands on a shoulder rests on it and
 * goes down on one side. Hair lies on the clothes, so it stays off the skin by their
 * thickness. The maps end at the lowest place of the body, which no hair passes.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the front and the back map, and
 *   one side of the shoulder for the whole of a hair. The top map takes the place of its
 *   search by turns
 *
 * @param skin Rest body in figure metres.
 * @param centre Middle of the head.
 * @param neck Height of the neck's base joint, metres.
 */
export function prepareHumanHairBody(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh">,
  centre: AutoMovieVector3Tuple,
  neck: number,
): IHumanHairBody {
  const roof: number = neck - centre[1] + ROOF;
  // A short lock can test the roof without ever reaching the shoulders.
  let maps: IHumanHairBody | undefined;
  return {
    roof,
    get side(): IHumanHairBody["side"] {
      return (maps ??= project(skin.bodyMesh, centre, roof)).side;
    },
    get clear(): IHumanHairBody["clear"] {
      return (maps ??= project(skin.bodyMesh, centre, roof)).clear;
    },
  };
}

function project(
  { positions, indices }: IAutoMovieMesh,
  centre: AutoMovieVector3Tuple,
  roof: number,
): IHumanHairBody {
  let lowest: number = Infinity;
  for (let at: number = 1; at < positions.length; at += 3)
    lowest = Math.min(lowest, positions[at]! - centre[1]);
  const high: number = Math.max(1, Math.ceil((roof - lowest) / CELL));
  const front: Float64Array = new Float64Array(high * WIDE).fill(-Infinity);
  const back: Float64Array = new Float64Array(high * WIDE).fill(Infinity);
  const top: Float64Array = new Float64Array(DEEP * WIDE).fill(-Infinity);
  const corner: Float64Array = new Float64Array(9);
  for (let i: number = 0; i < indices!.length; i += 3) {
    const first: number = 3 * indices![i]!;
    const second: number = 3 * indices![i + 1]!;
    const third: number = 3 * indices![i + 2]!;
    // Reject a whole face only when all corners lie beyond the same edge.
    corner[1] = positions[first + 1]! - centre[1];
    corner[4] = positions[second + 1]! - centre[1];
    corner[7] = positions[third + 1]! - centre[1];
    if (Math.min(corner[1]!, corner[4]!, corner[7]!) > roof) continue;
    corner[2] = positions[first + 2]! - centre[2];
    corner[5] = positions[second + 2]! - centre[2];
    corner[8] = positions[third + 2]! - centre[2];
    if (
      Math.min(corner[2]!, corner[5]!, corner[8]!) > WIDE / 2 * CELL ||
      Math.max(corner[2]!, corner[5]!, corner[8]!) < -WIDE / 2 * CELL
    ) continue;
    corner[0] = positions[first]! - centre[0];
    corner[3] = positions[second]! - centre[0];
    corner[6] = positions[third]! - centre[0];
    const size: number = Math.max(
      AutoMovieGeometryMath.hypot(
        corner[3]! - corner[0]!,
        corner[4]! - corner[1]!,
        corner[5]! - corner[2]!,
      ),
      AutoMovieGeometryMath.hypot(
        corner[6]! - corner[0]!,
        corner[7]! - corner[1]!,
        corner[8]! - corner[2]!,
      ),
      AutoMovieGeometryMath.hypot(
        corner[6]! - corner[3]!,
        corner[7]! - corner[4]!,
        corner[8]! - corner[5]!,
      ),
    );
    const steps: number = Math.ceil(2 * size / CELL);
    for (let a: number = 0; a <= steps; ++a)
      for (let b: number = 0; b <= steps - a; ++b) {
        const u: number = steps === 0 ? 0 : a / steps;
        const v: number = steps === 0 ? 0 : b / steps;
        const x: number = corner[0]! +
          u * (corner[3]! -
          corner[0]!) +
          v * (corner[6]! -
          corner[0]!);
        const y: number = corner[1]! +
          u * (corner[4]! -
          corner[1]!) +
          v * (corner[7]! -
          corner[1]!);
        const z: number = corner[2]! +
          u * (corner[5]! -
          corner[2]!) +
          v * (corner[8]! -
          corner[2]!);
        if (y > roof || Math.abs(z) > WIDE / 2 * CELL) continue;
        const across: number = Math.min(
          WIDE - 1,
          Math.max(0, Math.floor(z / CELL + WIDE / 2)),
        );
        const at: number = WIDE * Math.min(high - 1, Math.max(0, Math.floor((roof - y) / CELL))) +
          across;
        front[at] = Math.max(front[at]!, x);
        back[at] = Math.min(back[at]!, x);
        const floor: number = WIDE * Math.min(DEEP - 1, Math.max(0, Math.floor(x / CELL + DEEP / 2))) +
          across;
        top[floor] = Math.max(top[floor]!, y);
      }
  }

  /** Cell of the front and back maps, minus one outside them. */
  function find(y: number, z: number): number {
    const down: number = Math.floor((roof - y) / CELL);
    const across: number = Math.floor(z / CELL + WIDE / 2);
    return down < 0 || down >= high || across < 0 || across >= WIDE
      ? -1
      : WIDE * down + across;
  }

  return {
    roof,
    side(x: number, z: number): 1 | -1 {
      // The shoulder's ridge, at the first height where the body is whole.
      const across: number = Math.min(WIDE - 1, Math.max(0, Math.floor(z / CELL + WIDE / 2)));
      for (let at: number = across; at < high * WIDE; at += WIDE)
        if (front[at]! - back[at]! > THICK)
          return x >= (front[at]! + back[at]!) / 2 ? 1 : -1;
      return x >= 0 ? 1 : -1;
    },
    clear(
      points: Float64Array,
      at: number,
      gap: number,
      side: number,
    ): boolean {
      const margin: number = gap + CLOTH;
      const x: number = points[at]!;
      const y: number = points[at + 1]!;
      const z: number = points[at + 2]!;
      const cell: number = find(y - margin, z);
      if (cell === -1 || front[cell] === -Infinity) return false;
      if (x > front[cell]! + margin || x < back[cell]! - margin) return false;
      const deep: number = Math.floor(x / CELL + DEEP / 2);
      const roofed: number = deep < 0 || deep >= DEEP
        ? -Infinity
        : top[WIDE * deep + Math.floor(z / CELL + WIDE / 2)]!;
      // On top of the shoulder a hair rests, and deeper it goes to its side.
      if (roofed !== -Infinity && roofed + margin - y < REST) {
        if (roofed + margin <= y) return false;
        points[at + 1] = roofed + margin;
      } else {
        const outside: number = side > 0 ? front[cell]! + margin : back[cell]! - margin;
        if (x === outside) return false;
        points[at] = outside;
      }
      return true;
    },
  };
}

/** Edge of a cell, metres. */
const CELL: number = 0.005;

/** Cells across and in depth. */
const WIDE: number = 90;
const DEEP: number = 80;

/** Height of the maps' upper edge over the neck's base, metres. */
const ROOF: number = 0.03;

/** Depth of a body that a side can be told of, metres. */
const THICK: number = 0.06;

/** ESTIMATE: distance of the outside of a shirt from the skin, metres. */
const CLOTH: number = 0.008;

/** Depth under the top of a clothed shoulder from which a hair is lifted onto it, metres. */
const REST: number = 0.02 + CLOTH;
