import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * The authored capture point and its rate, the command the plan phase follows
 * where IHMC follows its planner's (`physicalBalancePlan`): xi_a = c_a + c_a' /
 * omega, rate c_a' + c_a'' / omega, from the authored centre of mass
 * (`physicalAuthoredCapture.center`), its velocity and acceleration
 * (`trackPhysicalWorld`); without them, as in a recording made before they were
 * read, the centre at rest.
 * Parameter profile: The body's segments and mass.
 * Returns: The capture point and its rate, world x and z, of the body's
 * readings, the recovery's state and the pendulum's rate, per second.
 */
export function preparePhysicalAuthoredCapture(
  profile: physicalAuthoredCapture.IProfile,
): (
  sense: physicalAuthoredCapture.ISense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
  omega: number,
) => physicalAuthoredCapture.IDesired {
  const centerOf: ReturnType<typeof physicalAuthoredCapture.prepareCenter> =
    physicalAuthoredCapture.prepareCenter(profile);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (sense, state, omega) => {
    const center: IAutoMovieVector3 = centerOf(sense, state);
    const velocity: IAutoMovieVector3 = sense.command?.velocity ?? zero;
    const acceleration: IAutoMovieVector3 = sense.command?.acceleration ?? zero;
    return {
      position: {
        x: center.x + velocity.x / omega,
        z: center.z + velocity.z / omega,
      },
      velocity: {
        x: velocity.x + acceleration.x / omega,
        z: velocity.z + acceleration.z / omega,
      },
    };
  };
}

/*
 * The authored command's types and its centre.
 */
export namespace physicalAuthoredCapture {
  /*
   * A planned capture point and its rate.
   */
  export type IDesired = NonNullable<
    IAutoMoviePhysicalRecoveryState["desired"]
  >;

  /*
   * What the capture reads of the body's readings.
   */
  export type ISense = Pick<
    AutoMovieEnginePhysicalBalanceTypes.ISense,
    "command" | "targets"
  >;

  /*
   * What it reads of the body.
   */
  export type IProfile = Pick<
    AutoMovieEnginePhysicalBalanceTypes.ISense["profile"],
    "segments" | "mass"
  >;

  /*
   * The authored centre of mass moved by the landed root offset, as the
   * authored goals are: the command's (`trackPhysicalWorld`), else the authored
   * segments' centre.
   * Parameter profile: The body's segments and mass.
   * Returns: The centre, world metres, of the body's readings and the
   * recovery's state.
   */
  export function prepareCenter(
    profile: IProfile,
  ): (
    sense: ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
  ) => IAutoMovieVector3 {
    const weights: readonly number[] = profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): number =>
        segment.mass / profile.mass,
    );
    return (sense, state) => {
      const offset: IAutoMovieVector3 = state.rootOffset ?? { x: 0, y: 0, z: 0 };
      const authored: IAutoMovieVector3 =
        sense.command?.center ??
        profile.segments.reduce(
          (
            sum: IAutoMovieVector3,
            segment: IAutoMoviePhysicalSegment,
            index: number,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              sum,
              AutoMovieEngineVector3.scale(
                AutoMovieEnginePhysics.physicalSupportPoint(
                  sense.targets[segment.bone]!,
                  segment.centerOfMass,
                ),
                weights[index]!,
              ),
            ),
          { x: 0, y: 0, z: 0 },
        );
      return AutoMovieEngineVector3.add(authored, offset);
    };
  }
}
