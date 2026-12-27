import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshSkin } from "@automovie/interface";

import type { IHumanWeightStep } from "./IHumanWeightStep";

/**
 * Find where a skin passes weight between two joints most abruptly.
 *
 * Every edge of the mesh counts. The weight that changes joints along an edge
 * is half the sum of the absolute changes of its two rows. An edge without
 * length is skipped, because it has no slope.
 *
 * @returns The steepest edge of each pair of joints, steepest first.
 */
export function measureHumanWeightSteps(
  mesh: Pick<IAutoMovieMesh, "positions" | "indices"> & { readonly skin: IAutoMovieMeshSkin },
): IHumanWeightStep[] {
  const { positions, skin } = mesh;
  const { joints, boneIndices, weights } = skin;
  const indices: ArrayLike<number> =
    mesh.indices ?? Array.from({ length: positions.length / 3 }, (_, v) => v);
  const stride: number = skin.influences ?? 4;
  const change: Float64Array = new Float64Array(joints.length);
  const steepest: Map<number, IHumanWeightStep> = new Map();
  for (let i = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    for (let k = 0; k < stride; ++k) {
      change[boneIndices[stride * a + k]!]! -= weights[stride * a + k]!;
      change[boneIndices[stride * b + k]!]! += weights[stride * b + k]!;
    }
    let moved: number = 0;
    let gains: number = -1;
    let loses: number = -1;
    let most: number = 0;
    let least: number = 0;
    // A joint that both rows hold is read once, because its change is cleared.
    for (let k = 0; k < 2 * stride; ++k) {
      const joint: number = boneIndices[k < stride ? stride * a + k : stride * b + k - stride]!;
      const value: number = change[joint]!;
      change[joint] = 0;
      moved += Math.abs(value) / 2;
      if (value > most) [most, gains] = [value, joint];
      if (value < least) [least, loses] = [value, joint];
    }
    if (gains < 0 || loses < 0) continue;
    const [ax, ay, az] = [positions[3 * a]!, positions[3 * a + 1]!, positions[3 * a + 2]!];
    const [bx, by, bz] = [positions[3 * b]!, positions[3 * b + 1]!, positions[3 * b + 2]!];
    const length: number = 1000 * AutoMovieGeometryMath.hypot(bx - ax, by - ay, bz - az);
    if (length === 0) continue;
    const slope: number = moved / length;
    const [low, high] = gains < loses ? [gains, loses] : [loses, gains];
    const pair: number = low * joints.length + high;
    const prior: IHumanWeightStep | undefined = steepest.get(pair);
    if (prior && prior.slope >= slope) continue;
    steepest.set(pair, {
      joints: [joints[low]!, joints[high]!], moved, length, slope,
      position: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2],
    });
  }
  return [...steepest.values()].sort((a, b) => b.slope - a.slope);
}
