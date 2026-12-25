import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILocked } from "./ILocked";
import type { IStop } from "./IStop";

/**
 * Tell what stops when locks begin on coordinates that still move.
 *
 * A coordinate whose speed nothing states has come to rest by then and has no entry, as has one
 * that goes no farther than the tolerance in a second, and a channel, which moves no mass. For a
 * stated speed the momentum is that of the body seen from its root, which goes on as it went. Where the
 * common mass moves the root itself, the weight of this change shifts to the root and nothing from
 * outside pushes.
 *
 * @param settled The movement from which the locks were read.
 */
export function stopsOfLocks(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  settled: readonly IAutoMovieResolvedPieces[],
  locked: readonly ILocked[],
): IAutoMovieStagingResult<readonly IStop[]> {
  const { distance, angle } = staging.staging.tolerance;
  const groups: ILocked[][] = [];
  for (const one of locked) {
    const { link, unit } = staging.bodies[one.body]!.rig.coordinates[one.coordinate]!;
    if (link < 0 || Math.abs(one.rate) <= (unit === "deg" ? angle : distance))
      continue;
    const same: ILocked[] | undefined = groups.find(
      ([first]) => first!.statement === one.statement && first!.body === one.body && first!.interval.start === one.interval.start,
    );
    if (same === undefined) groups.push([one]);
    else same.push(one);
  }
  const stops: IStop[] = [];
  for (const group of groups) {
    const { statement, body, interval: { start: second } } = group[0]!;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces: settled,
      bodies: [body],
      second,
      side: "left",
    });
    if (!pose.success) return pose;
    const own: IAutoMovieResolvedPose.IBody | undefined = pose.value.bodies[0];
    if (own === undefined) continue;
    const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree(
      { rig: staging.bodies[body]!.rig, pose: own, want: { mass: true } },
    );
    if (!swept.success) return swept;
    const { mass, centre, derivative, turning } = swept.value.mass!;
    const width: number = derivative.length / 3;
    /** What the rates that end have given. Behind the six freedoms of the root stand the coordinates. */
    const lost = (matrix: Float64Array, factor: number): IAutoMovieVector3 => {
      const [x, y, z] = [0, 1, 2].map((row) =>
        group.reduce(
          (sum, { coordinate, rate }) => sum - factor * matrix[row * width + 6 + coordinate]! * rate,
          0,
        ),
      );
      return { x: x!, y: y!, z: z! };
    };
    stops.push({
      statement,
      body,
      second,
      coordinates: Int32Array.from(group, ({ coordinate }) => coordinate),
      at: centre,
      impulse: lost(derivative, mass),
      moment: lost(turning, 1),
    });
  }
  return { success: true, value: stops };
}
