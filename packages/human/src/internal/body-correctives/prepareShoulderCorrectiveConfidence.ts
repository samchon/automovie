import type { AutoMovieSkinJoint } from "@automovie/interface";

/**
 * The donor displacement was trained with the donor's own deltoid weights.
 * Reduce its influence where the relaxed humerus and chest share the turn.
 * Four times the product of their masses peaks at one for an equal split.
 * Two e-folds at that split reduced normal reversals across the abduction
 * sweep while retaining a nonzero contribution. Pure rows keep unit gain.
 */
export function prepareShoulderCorrectiveConfidence(
  palette: readonly AutoMovieSkinJoint[],
  slots: ArrayLike<number>,
  weights: ArrayLike<number>,
  stride: number,
): (vertex: number) => number {
  const groups = palette.map((name) => {
    if (name.startsWith("rightUpperArm")) return 1;
    if (name.startsWith("leftUpperArm")) return 2;
    if (name === "rightShoulder") return 3;
    if (name === "leftShoulder") return 4;
    if (name === "chest" || name === "upperChest" || name === "spine") return 5;
    return 0;
  });
  return (vertex: number): number => {
    let right = 0, left = 0, rightShoulder = 0, leftShoulder = 0, trunk = 0;
    const first = vertex * stride;
    for (let k = first; k < first + stride; ++k) {
      const w = weights[k]!;
      if (w === 0) continue;
      switch (groups[slots[k]!]) {
        case 1: right += w; break;
        case 2: left += w; break;
        case 3: rightShoulder += w; break;
        case 4: leftShoulder += w; break;
        case 5: trunk += w; break;
        default: break;
      }
    }
    const overlap = right * (trunk + rightShoulder) + left * (trunk + leftShoulder);
    return overlap === 0 ? 1 : Math.exp(-8 * overlap);
  };
}
