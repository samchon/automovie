import { AutoMovieGeometryRigidTransform, AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading, AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { holdTransform } from "./holdTransform";
import { keptDirections } from "./keptDirections";
import { placeFramesIn } from "./placeFramesIn";
import { relativeTo } from "./relativeTo";
import { stagingFinding } from "./stagingFinding";

/**
 * Put every body that one relation places whole onto its holder, a holder before what it
 * holds. No solve is needed: the place is a product of three known frames.
 *
 * @param pose Every body, with the holders where they are now.
 */
export function placeCarried(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly carried: readonly IAutoMovieResolvedOrder.ICarried[];
  readonly kept: readonly AutoMovieKinematicsPoseSolve.IKept[];
  readonly pose: IAutoMovieResolvedPose;
}): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const { passes, staging, reads, kept } = props;
  let pose: IAutoMovieResolvedPose = props.pose;
  for (const { body, statement } of props.carried) {
    const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find((one) => one.body === body);
    if (own === undefined) continue;
    const had: IAutoMovieStagingResult<Float64Array | null> = keptDirections({ passes, staging, reads, relation: statement, kept });
    if (!had.success) return had;
    const hold: IAutoMovieRigidTransform | null = holdTransform(staging, statement, had.value);
    if (hold === null)
      return {
        success: false,
        value: null,
        errors: [
          stagingFinding({
            kind: "unsupported",
            segments: [],
            value: staging.statements[statement]!.address.path.join("/"),
            expected: "A hold with six fixed numbers",
            reason: `${staging.bodies[body]!.id} is carried by a relation whose hold changes over time, and that is not computed yet.`,
            fix: "Hold fixed numbers, or let the body follow a path.",
          }),
        ],
      };
    const frames = staging.statements[statement]!.frames;
    const first: boolean = frames[0]!.type === "fixed" && frames[0]!.body === body;
    const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn({
      passes,
      staging,
      pose,
      frames: first ? [frames[1]!, frames[0]!] : [frames[0]!, frames[1]!],
      relations: [],
    });
    if (!placed.success) return placed;
    const [holder, mine] = placed.value as readonly [
      AutoMovieKinematicsFrameReading.IPlaced,
      AutoMovieKinematicsFrameReading.IPlaced,
    ];
    const target: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(holder.at)(
      first ? AutoMovieGeometryRigidTransform.inverse(hold) : hold,
    );
    const root: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(target)(
      relativeTo(mine.at, own.root),
    );
    pose = {
      bodies: pose.bodies.map((one) =>
        one === own ? { ...own, root, velocity: rideOn(holder, root.position) } : one,
      ),
    };
  }
  return { success: true, value: pose };
}

/** Velocity of a point that is rigid in a moving frame, or `null` when that has none. */
function rideOn(
  { at, velocity }: AutoMovieKinematicsFrameReading.IPlaced,
  point: IAutoMovieVector3,
): Required<IAutoMovieStagingVelocity> | null {
  if (velocity === null) return null;
  return {
    linear: AutoMovieGeometryVector3.addScaled(
      velocity.linear,
      AutoMovieGeometryVector3.cross(velocity.angular, AutoMovieGeometryVector3.subtract(point, at.position)),
      AutoMovieGeometryMath.radians(1),
    ),
    angular: velocity.angular,
  };
}
