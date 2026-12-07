import type { IAutoMovieSwivelNear } from "@automovie/interface";

/**
 * A leg's swivel the shorter way round on its ends' common branch; a leg whose
 * ends differ in branch, or lack a seed, is swept as before.
 */
export type Between = ((w: number) => IAutoMovieSwivelNear) | undefined;
