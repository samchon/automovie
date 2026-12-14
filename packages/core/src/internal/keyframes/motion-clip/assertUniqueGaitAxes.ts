import type { IAutoMovieGaitLimb } from "@automovie/interface";

/** Refuse a gait with two rows on one bone's axis. */
export function assertUniqueGaitAxes(
  limbs: readonly IAutoMovieGaitLimb[],
): void {
  for (let i: number = 0; i < limbs.length; ++i) {
    const limb: IAutoMovieGaitLimb = limbs[i]!;
    const axis: NonNullable<IAutoMovieGaitLimb["axis"]> =
      limb.axis ?? "flexion";
    for (let k: number = 0; k < i; ++k)
      if (
        limbs[k]!.bone === limb.bone &&
        (limbs[k]!.axis ?? "flexion") === axis
      )
        throw new Error(`duplicate gait row for ${limb.bone}.${axis}`);
  }
}
