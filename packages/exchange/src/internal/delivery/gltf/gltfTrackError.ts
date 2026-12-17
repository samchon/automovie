import type { IGltfTrack } from "./IGltfTrack";

/**
 * Euclidean translation distance, shortest quaternion arc or component maximum.
 *
 * Rotation budgets use local radians. reportGltfDisplacement converts the
 * verified maximum to a separate diagnostic in metres after all tracks finish.
 * For unit quaternions the shorter chord is 2 sin(theta / 4). The chord avoids
 * subtracting almost equal numbers from one in the inverse cosine formula.
 */
export function gltfTrackError(
  track: IGltfTrack,
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
): number {
  if (track.channel.path === "translation")
    return Math.hypot(actual[0]! - expected[0]!, actual[1]! - expected[1]!, actual[2]! - expected[2]!);
  if (track.channel.path === "rotation") {
    const scale: number = 1 /
      Math.hypot(actual[0]!, actual[1]!, actual[2]!, actual[3]!);
    // Normalize both sides identically. A second normalization of only one
    // side can turn an identical STEP limit into a nonzero angular error.
    const reference: number = 1 /
      Math.hypot(expected[0]!, expected[1]!, expected[2]!, expected[3]!);
    let minus: number = 0;
    let plus: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const a: number = actual[i]! * scale;
      const b: number = expected[i]! * reference;
      minus += (a - b) * (a - b);
      plus += (a + b) * (a + b);
    }
    return 4 * Math.asin(Math.sqrt(Math.min(minus, plus)) / 2);
  }
  let maximum: number = 0;
  for (let i: number = 0; i < track.width; ++i)
    maximum = Math.max(maximum, Math.abs(actual[i]! - expected[i]!));
  return maximum;
}
