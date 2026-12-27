import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { prepareLoftSlide } from "./prepareLoftSlide";

/**
 * Tell how a part rises over the skin that it meets, per length along the part and per turn.
 *
 * A rim leaves this slope at a right angle on either part, to its left or to its right as the
 * charts are wound. Along the first and the second part the rim runs with opposite windings, so
 * the two slopes are given to the same side of it. One sign for the whole rim remains open.
 *
 * @param which The part among the two whose foot is told, 0 for the one that comes out.
 */
export function slopeLoftRim(
  slide: Pick<ReturnType<typeof prepareLoftSlide>, "differential" | "hand">,
  which: 0 | 1,
  places: readonly [ILoftPlace, ILoftPlace],
): ILoftSkinNet.IRimFoot["slope"] {
  const foot: ILoftPlace = places[which];
  const { normal } = foot;
  const across: Vector = places[1 - which]!.normal;
  const cosine: number = inner(normal, across);
  const sense: number = slide.hand * (which === 0 ? -1 : 1);
  const [axis, round] = slide.differential(foot);
  const slope = (way: Vector): number => sense * (inner(across, way) - cosine * inner(normal, way));
  return [slope(axis), slope(round)];
}

type Vector = readonly [number, number, number];

const inner = ([a, b, c]: Vector, [x, y, z]: Vector): number => a * x + b * y + c * z;
