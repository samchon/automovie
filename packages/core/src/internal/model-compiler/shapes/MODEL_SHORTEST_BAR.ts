/**
 * The least distance between a bar's ends, metres: `mjEPS` of MuJoCo
 * `da8449a12f` `src/user/user_util.h`, below which `mjCGeom::Compile` refuses a
 * bar.
 */
export const MODEL_SHORTEST_BAR: number = 1e-14;
