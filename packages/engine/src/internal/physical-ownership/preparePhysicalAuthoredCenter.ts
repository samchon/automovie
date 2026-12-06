import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IPhysicalAuthoredCenterResult,
} from "./IPhysicalAuthoredCenterResult";
import type {
  IPhysicalAuthoredCenterSegment,
} from "./IPhysicalAuthoredCenterSegment";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";

export function preparePhysicalAuthoredCenter(
  profile: IAutoMoviePhysicalProfile,
): (
  goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
) => IPhysicalAuthoredCenterResult {
  const segments: readonly IPhysicalAuthoredCenterSegment[] =
    profile.segments.map(
      (segment): IPhysicalAuthoredCenterSegment => ({
        bone: segment.bone,
        centerOfMass: segment.centerOfMass,
        share: segment.mass / profile.mass,
      }),
    );
  return (
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ): IPhysicalAuthoredCenterResult => {
  /*
   * The authored pose's centre of mass and its velocity, world: each segment's
   * centre of mass carried by its sampled authored pose, p + R c, and moving with
   * its sampled linear and angular velocity, v + w x (R c), weighted by the
   * segment's share of the body's mass.
   * @param profile The body's provider profile.
   * @param goals The authored targets sampled this substep, by bone.
   * @returns The centre, metres, and its velocity, metres per second.
   */
    let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { bone, centerOfMass, share } of segments) {
      const goal: IAutoMovieSamplePhysicalTarget.IResult = goals[bone]!;
      const arm: IAutoMovieVector3 = rotateVector(
        goal.pose.rotation,
        centerOfMass,
      );
      center = add(
      center,
      scale(
        add(goal.pose.position, arm),
        share,
      ),
    );
      velocity = add(
      velocity,
      scale(
        add(
          goal.velocity,
          cross(goal.angularVelocity, arm),
        ),
        share,
      ),
    );
    }
    return { center, velocity };
  };
}
