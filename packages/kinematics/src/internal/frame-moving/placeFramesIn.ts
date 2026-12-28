import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPasses } from "../leg-solving/IPasses";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { addWarnings } from "../staged-answers/addWarnings";
import { frameNeeds } from "./frameNeeds";

/**
 * Place frames in the world while the bodies stand in one pose.
 *
 * Only a common mass needs the relations and the bodies they let the named bodies carry.
 */
export function placeFramesIn(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly pose: IAutoMovieResolvedPose;
  readonly frames: readonly IAutoMovieResolvedFrame[];
  /** Numbers of the relations that hold there. */
  readonly relations: Iterable<number>;
  readonly needs?: ReturnType<typeof frameNeeds>;
  readonly kept?: readonly AutoMovieKinematicsFrameReading.IKept[];
  /** Where the sites on loose parts are that the frames read. No pose tells it. */
  readonly loose?: readonly AutoMovieKinematicsFrameReading.ILoose[];
  readonly bases?: IAutoMovieResolvedPose | null;
}): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> {
  const warnings: StagedFinding[] = [];
  const { relations, named, masses, read } = props.needs ?? frameNeeds(props);
  const sweep = (
    pose: IAutoMovieResolvedPose,
  ): IAutoMovieStagingResult<readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[]> => {
    const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = [];
    for (const body of named) links[body] = null;
    for (const one of pose.bodies) {
      if (!named.has(one.body)) continue;
      const { rig } = props.staging.bodies[one.body]!;
      const own: readonly number[] | null = read.get(one.body) ?? null;
      const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = props.passes.sweepTree(
        {
          rig,
          pose: one,
          want: {
            ...(own === null ? {} : { links: Int32Array.from(own) }),
            velocities: one.velocity !== null && one.rates !== null,
            mass: masses.has(one.body),
          },
        },
      );
      if (!swept.success) return swept;
      for (const warning of swept.warnings ?? []) warnings.push(warning);
      links[one.body] = swept.value;
    }
    return { success: true, value: links };
  };

  const links: IAutoMovieStagingResult<readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[]> = sweep(
    props.pose,
  );
  if (!links.success)
    return addWarnings<readonly AutoMovieKinematicsFrameReading.IPlaced[]>(links, [{ warnings }]);
  let bases: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[] | null = props.bases === props.pose
    ? links.value
    : null;
  if (bases === null && props.bases !== undefined && props.bases !== null) {
    const swept: IAutoMovieStagingResult<readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[]> = sweep(
      props.bases,
    );
    if (!swept.success)
      return addWarnings<readonly AutoMovieKinematicsFrameReading.IPlaced[]>(swept, [{ warnings }]);
    bases = swept.value;
  }
  const placed = props.passes.placeFrames({
    bodies: props.staging.bodies,
    relations,
    loose: props.loose ?? [],
    frames: props.frames,
    links: links.value,
    bases,
    kept: props.kept ?? [],
    tolerance: props.staging.staging.tolerance.distance,
  });
  return warnings.length ? addWarnings(placed, [{ warnings }]) : placed;
}
