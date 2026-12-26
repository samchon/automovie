import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ISweptLinks } from "./ISweptLinks";

const RADIAN: number = Math.PI / 180;

/**
 * The change of one link with each freedom, by rows: its place in metres, then its turn
 * in degrees, for one metre of a slide or shift and one degree of a turn.
 *
 * What carries a link that came off moves it no more, so its columns are 0.
 *
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio): translating joint Jacobian columns to a link origin.
 */
export function writeDerivative(
  rig: IAutoMovieResolvedRig,
  { frames, turns, shifts, parted }: ISweptLinks,
  link: number,
): Float64Array {
  const width: number = 6 + rig.coordinates.length;
  const w2: number = 2 * width;
  const w3: number = 3 * width;
  const w4: number = 4 * width;
  const w5: number = 5 * width;
  const out: Float64Array = new Float64Array(6 * width);
  const fOff: number = 7 * link;
  const x: number = frames[fOff]! - frames[0]!;
  const y: number = frames[fOff + 1]! - frames[1]!;
  const z: number = frames[fOff + 2]! - frames[2]!;
  const hasParted: boolean = parted.size > 0;
  const rigLinks = rig.links;
  const rigCoords = rig.coordinates;

  for (let above: number = link; above > 0; above = rigLinks[above]!.parent) {
    if (hasParted && parted.has(above)) return out;
    const { first, count } = rigLinks[above]!;
    const end: number = first + count;
    for (let index: number = first; index < end; ++index) {
      const freedom: number = 6 + index;
      const unit: number = rigCoords[index]!.motion === "slide" ? 1 : RADIAN;
      const col: number = 3 * freedom;
      const a: number = turns[col]!;
      const b: number = turns[col + 1]!;
      const c: number = turns[col + 2]!;
      out[freedom] = unit * (shifts[col]! + b * z - c * y);
      out[width + freedom] = unit * (shifts[col + 1]! + c * x - a * z);
      out[w2 + freedom] = unit * (shifts[col + 2]! + a * y - b * x);
      out[w3 + freedom] = a;
      out[w4 + freedom] = b;
      out[w5 + freedom] = c;
    }
  }
  for (let freedom: number = 0; freedom < 6; ++freedom) {
    const unit: number = freedom < 3 ? 1 : RADIAN;
    const col: number = 3 * freedom;
    const a: number = turns[col]!;
    const b: number = turns[col + 1]!;
    const c: number = turns[col + 2]!;
    out[freedom] = unit * (shifts[col]! + b * z - c * y);
    out[width + freedom] = unit * (shifts[col + 1]! + c * x - a * z);
    out[w2 + freedom] = unit * (shifts[col + 2]! + a * y - b * x);
    out[w3 + freedom] = a;
    out[w4 + freedom] = b;
    out[w5 + freedom] = c;
  }
  return out;
}
