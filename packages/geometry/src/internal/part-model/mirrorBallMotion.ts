import type {
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Mirror an `IAutoMovieRigJointBall` across a coordinate plane (`across`) under
 * the canonical `mirrorFrame` reflection `R' = M_a R M_a`.
 *
 * Negating the reflected directions (`v' = -M_a v`, a proper 180-degree rotation
 * about `across`) yields `Q'(x, y, twist) === M_a Q(x, y, twist) M_a` for every
 * swing and twist angle simultaneously, preserving positive coordinate sense,
 * bounds, rest values, `border.rows`, and `twistBySwing` unchanged.
 */
export function mirrorBallMotion(
  motion: IAutoMovieRigJointBall,
  across: "x" | "y" | "z",
): IAutoMovieRigJointBall {
  const negFlip = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: across === "x" ? v.x : (v.x === 0 ? 0 : -v.x),
    y: across === "y" ? v.y : (v.y === 0 ? 0 : -v.y),
    z: across === "z" ? v.z : (v.z === 0 ? 0 : -v.z),
  });
  return {
    ...motion,
    axis: negFlip(motion.axis),
    side: negFlip(motion.side),
    ...(motion.border !== undefined
      ? {
          border: {
            pole: negFlip(motion.border.pole),
            from: negFlip(motion.border.from),
            rows: motion.border.rows,
          },
        }
      : {}),
  };
}
