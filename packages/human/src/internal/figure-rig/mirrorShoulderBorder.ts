import type { IAutoMovieRigJointBall } from "@automovie/interface";

/**
 * Reflect a shoulder border across the sagittal plane (`x -> -x`).
 *
 * Because the reflection reverses orientation (`across_R = -M(across_L)`), azimuth `a`
 * on the opposite arm maps to `(360 - a) % 360`.
 */
export function mirrorShoulderBorder(
  border: IAutoMovieRigJointBall.IBorder,
): IAutoMovieRigJointBall.IBorder {
  const rows = border.rows
    .map(({ at, most }) => ({ at: at === 0 ? 0 : 360 - at, most }))
    .sort((a, b) => a.at - b.at);
  return {
    pole: { x: -border.pole.x, y: border.pole.y, z: border.pole.z },
    from: { x: -border.from.x, y: border.from.y, z: border.from.z },
    rows,
  };
}
