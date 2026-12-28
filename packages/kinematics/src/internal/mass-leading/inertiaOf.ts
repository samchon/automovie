import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { inertiaOfMasses } from "./inertiaOfMasses";
import { sweepMasses } from "./sweepMasses";

/**
 * Tell the inertia of all bodies of a pose, taken as one stiff thing, about their common centre of
 * mass.
 *
 * It is asked only where something beside weight turns them, because a flight under weight alone turns
 * evenly.
 *
 * @param body Number of the body whose root gives the axes.
 * @returns xx, yy, zz, yz, zx, xy, kg m squared.
 */
export function inertiaOf(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  { bodies }: IAutoMovieResolvedPose,
  body: number,
): IAutoMovieStagingResult<Float64Array> {
  const swept: ReturnType<typeof sweepMasses> = sweepMasses(
    passes,
    staging,
    bodies,
  );
  return swept.success
    ? { success: true, value: inertiaOfMasses(swept.value, bodies, body) }
    : swept;
}
