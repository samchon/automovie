import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanBodySkinInput } from "./IHumanBodySkinInput";

/**
 * Give each right vertex the weights of the left vertex that it reflects, with
 * the joints of the other side.
 *
 * The two sides are solved together only up to rounding and the way each is
 * triangulated, so a symmetric skin ends up bound a little unevenly. A skeleton whose sides differ keeps every row, and so does a
 * vertex without a reflection.
 *
 * @param pairs Every vertex's reflection, as `pairHumanSkinSides` finds it.
 * @param slots Joint slots of every vertex, changed in place.
 * @param weights Weights of the same slots, changed in place.
 */
export function mirrorHumanSkinWeights(
  { positions, palette, paletteIndex, jointPositions }:
  Pick<IHumanBodySkinInput, "positions" | "palette" | "jointPositions"> & {
    readonly paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  },
  pairs: ArrayLike<number>, slots: number[], weights: number[],
): void {
  for (const [name, [x, y, z]] of jointPositions) {
    const other = jointPositions.get(opposite(name));
    if (!other || other[0] !== x || other[1] !== y || other[2] !== -z) return;
  }
  const swapped: number[] = palette.map(
    (name, slot) => paletteIndex.get(opposite(name)) ?? slot,
  );
  const stride: number = slots.length / pairs.length;
  for (let to = 0; to < pairs.length; ++to) {
    const from: number = pairs[to]!;
    // The left side has the negative z.
    if (from < 0 || !(positions[3 * to + 2]! > 0)) continue;
    for (let i = 0; i < stride; ++i) {
      slots[stride * to + i] = swapped[slots[stride * from + i]!]!;
      weights[stride * to + i] = weights[stride * from + i]!;
    }
  }
}

function opposite(name: AutoMovieSkinJoint): AutoMovieSkinJoint {
  return name.replace(/^(left|right)/, (side) => (side === "left"
    ? "right"
    : "left")) as AutoMovieSkinJoint;
}
