/**
 * Refuse a skin in which a point follows no joint, or follows its joints by wrong shares.
 *
 * A point without weight has no motion of its own to fall back on: tied to any joint, it stays
 * there and draws a spike when its limb lifts.
 *
 * @throws {Error} With the number of such points, and the first of them with its part and its place.
 */
export function admitHumanSkinRows({ positions, joints, boneIndices, weights, owners, coordinates }: {
  /** Rest xyz triples in body metres. */
  readonly positions: ArrayLike<number>;
  /** The number of joints that the skin can follow. */
  readonly joints: number;
  /** Rows of equal length, each influence a joint and its weight. */
  readonly boneIndices: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
  /** The parts of the surface. */
  readonly owners: readonly string[];
  /** `[owner, station, phase]` per vertex, or nothing where the skin keeps none. */
  readonly coordinates: ArrayLike<number>;
}): void {
  const count: number = positions.length / 3;
  const stride: number = weights.length / count;
  const complete: boolean = Number.isInteger(stride) &&
    boneIndices.length === weights.length;
  let wrong: number = 0;
  let first: number = 0;
  for (let v: number = 0; v < count; ++v) {
    let sum: number = 0;
    let valid: boolean = complete;
    for (let k: number = stride * v; valid && k < stride * (v + 1); ++k) {
      const weight: number = weights[k]!;
      const bone: number = boneIndices[k]!;
      valid =
        weight >= 0 && Number.isInteger(bone) && bone >= 0 && bone < joints;
      sum += weight;
    }
    if (valid && Math.abs(sum - 1) <= SUM_TOLERANCE) continue;
    if (wrong++ === 0) first = v;
  }
  if (wrong === 0) return;
  const part: string | undefined = owners[coordinates[3 * first]!];
  const place: string = [0, 1, 2].map((k: number): string => positions[3 * first + k]!.toFixed(4)).join(
    ", ",
  );
  throw new Error(
    `${wrong} of ${count} points of the skin have no complete weight. The first is point ${first}${part === undefined ? "" : ` of ${part}`} at (${place}) m.`,
  );
}

/** Own: far above the rounding of eight stored 16-bit shares, far below what a picture shows. */
const SUM_TOLERANCE: number = 1e-6;
