import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ISweptLinks } from "./ISweptLinks";

const RADIAN: number = Math.PI / 180;

/**
 * The change of one link with each freedom, by rows: its place in metres, then its turn
 * in degrees, for one metre of a slide or shift and one degree of a turn.
 *
 * What carries a link that came off moves it no more, so its columns are 0.
 *
 * @reference Pinocchio b4a22836a550cc3f76d9706bcc15d42ee7c9835e (BSD-2-Clause),
 * `include/pinocchio/src/algorithm/jacobian.hxx`, `translateJointJacobian`: the shared
 * columns are moved to the origin of the asked link.
 */
export function writeDerivative(
  rig: IAutoMovieResolvedRig,
  { frames, turns, shifts, parted }: ISweptLinks,
  link: number,
): Float64Array {
  const width: number = 6 + rig.coordinates.length;
  const out: Float64Array = new Float64Array(6 * width);
  const x: number = frames[7 * link]! - frames[0]!;
  const y: number = frames[7 * link + 1]! - frames[1]!;
  const z: number = frames[7 * link + 2]! - frames[2]!;
  const write = (freedom: number, slides: boolean): void => {
    const unit: number = slides ? 1 : RADIAN;
    const [a, b, c] = [
      turns[3 * freedom]!,
      turns[3 * freedom + 1]!,
      turns[3 * freedom + 2]!,
    ];
    out[freedom] = unit * (shifts[3 * freedom]! + b * z - c * y);
    out[width + freedom] = unit * (shifts[3 * freedom + 1]! + c * x - a * z);
    out[2 * width +
      freedom] =
      unit * (shifts[3 * freedom +
      2]! + a * y -
      b * x);
    out[3 * width + freedom] = a;
    out[4 * width + freedom] = b;
    out[5 * width + freedom] = c;
  };
  for (let above: number = link; above > 0; above = rig.links[above]!.parent) {
    if (parted.has(above)) return out;
    const { first, count } = rig.links[above]!;
    for (let index: number = first; index < first + count; ++index)
      write(6 + index, rig.coordinates[index]!.motion === "slide");
  }
  for (let freedom: number = 0; freedom < 6; ++freedom)
    write(freedom, freedom < 3);
  return out;
}
