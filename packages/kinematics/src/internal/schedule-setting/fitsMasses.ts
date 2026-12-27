import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "../mass-leading/IMassState";
import { massAt } from "../mass-leading/massAt";

/** Share of a tolerance that a pose may use, so that a bound above it can still lie within it. */
const SHARE: number = 1 - 1 / 512;

/**
 * Whether each common mass is at its place, moving as requested and within its borders.
 *
 * @param places What a solve would hear of the masses at the second of the pose.
 * @param interior Require room inside each support edge before separating its writers.
 */
export function fitsMasses(
  { passes, staging }: { readonly passes: Pick<IPasses, "sweepTree">; readonly staging: ITimed["staging"] },
  pose: IAutoMovieResolvedPose,
  places: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
  interior = false,
): IAutoMovieStagingResult<boolean> {
  const near: number = SHARE * staging.staging.tolerance.distance;
  // A record can give both a centre and the edges of its support.
  // Read its group only once, stopping at the first missed row.
  for (let row: number = 0; row < places.length;) {
    const { bodies } = places[row]!;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose,
      bodies,
    );
    if (!mass.success) return mass;
    const there: IAutoMovieVector3 = mass.value.centre;
    do {
      const { centre, edges, velocity } = places[row++]!;
      // A position match gives no evidence about the tangent of the new curve.
      // Only the axes that produce mass rows have a prescribed speed.
      if (velocity !== null && (
        (centre[0] !== null && velocity.x !== mass.value.velocity.x) ||
        (centre[1] !== null && velocity.y !== mass.value.velocity.y) ||
        (centre[2] !== null && velocity.z !== mass.value.velocity.z)
      )) return { success: true, value: false };
      const isAt: boolean = [there.x, there.y, there.z].every(
        (value, axis) => Math.abs(value - (centre[axis] ?? value)) <= near,
      );
      if (
        !isAt ||
        edges.some(({ normal, most }) => {
          const projection = AutoMovieGeometryVector3.dot(there, normal);
          return interior ? !(projection < most - near) : projection > most + near;
        })
      )
        return { success: true, value: false };
    } while (places[row]?.bodies === bodies);
  }
  return { success: true, value: true };
}
