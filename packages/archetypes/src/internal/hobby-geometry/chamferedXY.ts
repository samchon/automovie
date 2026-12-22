import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** A rectangle's corner cut as a share of its height. */
const CUT: number = 0.24;

/**
 * A rectangle in X and Y at one Z, between two heights and centred on one x,
 * with its corners cut by a share of the height. The width must exceed 0.48
 * heights.
 *
 * @param centerX The rectangle's middle along X.
 * @param width Size along X.
 * @param bottom Height of its lower edge.
 * @param height Size along Y.
 * @param z Place of the section along Z.
 * @returns The eight corners in order round the section.
 */
export function chamferedXY<D extends string>(
  centerX: Bind<D>,
  width: Bind<D>,
  bottom: Bind<D>,
  height: Bind<D>,
  z: Bind<D>,
): readonly Readonly<{ x: Bind<D>; y: Bind<D>; z: Bind<D> }>[] {
  const halfWidth = scaled(0.5, width);
  const chamfer = scaled(CUT, height);
  const left = difference(centerX, halfWidth);
  const right = sum(centerX, halfWidth);
  const top = sum(bottom, height);
  const low = sum(bottom, chamfer);
  const high = difference(top, chamfer);
  const innerLeft = sum(left, chamfer);
  const innerRight = difference(right, chamfer);
  return [
    { x: left, y: low, z },
    { x: innerLeft, y: bottom, z },
    { x: innerRight, y: bottom, z },
    { x: right, y: low, z },
    { x: right, y: high, z },
    { x: innerRight, y: top, z },
    { x: innerLeft, y: top, z },
    { x: left, y: high, z },
  ];
}
