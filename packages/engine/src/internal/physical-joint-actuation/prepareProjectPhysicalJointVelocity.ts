import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareComponent } from "../physical-joint-targets/prepareComponent";
import type {
  IProjectPhysicalJointVelocityAxis,
} from "./IProjectPhysicalJointVelocityAxis";
import type {
  IProjectPhysicalJointVelocityConstraint,
} from "./IProjectPhysicalJointVelocityConstraint";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { normalize } from "../rotation/quaternion";
import { prepareJointChartNearest } from "../physical-joint-chart/prepareJointChartNearest";
import { scale } from "../vectors/vector3";

export function prepareProjectPhysicalJointVelocity(
  axes: readonly IAutoMoviePhysicalJointAxis[],
  dt: number,
  order?: readonly IAutoMoviePhysicalJointAxis["axis"][],
): (
  current: IAutoMovieQuaternion,
  requested: IAutoMovieVector3,
) => IAutoMovieVector3 {
  /*
   * Project a motor's requested relative angular velocity onto the linearized
   * native coordinate box for the next substep: each coordinate's rate held
   * between the rates that reach its axis's ends within the substep.
   *
   * The box is read in the coordinates the solver limits the joint in. A joint
   * declaring a sequential chart (`order`) is limited on its chart's angles
   * (`projectPhysicalJointRotation`, `measurePhysicalJointLimits`), so its box is
   * read there, each free axis's rate the rate of its chart angle, as the
   * articulation drives it along the chart's axes (`solveXpbdArticulation`). A
   * compound rotation's independent twist coordinates differ from its chart
   * angles, and a box read in them sees ends the solver does not enforce: a
   * rotation inside its chart box read a fixed angle e past an end would ask e /
   * h of the motor every substep h, a speed growing as h shrinks that no position
   * correction removes, since the solver's velocities follow from its corrected
   * poses alone (Mueller, Macklin, Chentanez, Jeschke and Kim 2020, "Detailed
   * Rigid Body Simulation with Extended Position Based Dynamics", section 3.3, v
   * = dx / h). Otherwise, for theta = 2 atan2(qi, qw), the exact differential
   * includes the other quaternion components; projecting only the named
   * angular-velocity component fails at compound rotations, and eight cyclic
   * half-space passes bound work and preserve already admissible requests. This
   * constrains motor intent, not actual velocities or poses; native constraints
   * and the declared motor torque caps still govern motion.
   * @param current The joint's relative rotation.
   * @param axes Its free axes and their ranges.
   * @param requested The requested relative angular velocity, per axis.
   * @param dt The substep, seconds.
   * @param order The joint's sequential chart, when it declares one.
   * @returns The projected velocity.
   */
  if (dt <= 0)
    return (): IAutoMovieVector3 => {
    throw new Error("Invalid physical joint velocity timestep");
  };
  if (order !== undefined) {
    const nearest: (rotation: IAutoMovieQuaternion) => number[] =
      prepareJointChartNearest({ axes, order });
    function prepareClamp(
      name: IAutoMoviePhysicalJointAxis["axis"],
    ): (angles: readonly number[], value: number) => number {
      const axis: IAutoMoviePhysicalJointAxis | undefined = axes.find(
        (candidate): boolean => candidate.axis === name,
      );
      const at: number = order!.indexOf(name);
      if (
        axis === undefined ||
        axis.maximum - axis.minimum >= 2 * Math.PI
      )
        return (_, value) => value;
      const { minimum, maximum } = axis;
      return (angles, value) => {
        const angle: number | undefined = angles[at];
        return angle === undefined
          ? value
          : Math.max(
              (minimum - angle) / dt,
              Math.min((maximum - angle) / dt, value),
            );
      };
    }
    const clampX: ReturnType<typeof prepareClamp> = prepareClamp("x");
    const clampY: ReturnType<typeof prepareClamp> = prepareClamp("y");
    const clampZ: ReturnType<typeof prepareClamp> = prepareClamp("z");
    return (
      current: IAutoMovieQuaternion,
      requested: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const angles: number[] = nearest(
        normalize(current),
      );
      return {
        x: clampX(angles, requested.x),
        y: clampY(angles, requested.y),
        z: clampZ(angles, requested.z),
      };
    };
  }
  const freeX: boolean = axes.some((free) => free.axis === "x");
  const freeY: boolean = axes.some((free) => free.axis === "y");
  const freeZ: boolean = axes.some((free) => free.axis === "z");
  const limited: readonly IProjectPhysicalJointVelocityAxis[] = axes
    .filter((axis) => !(axis.maximum - axis.minimum >= 2 * Math.PI))
    .map((axis): IProjectPhysicalJointVelocityAxis => ({
      read: prepareComponent(axis.axis),
      unit: {
        x: axis.axis === "x" ? 1 : 0,
        y: axis.axis === "y" ? 1 : 0,
        z: axis.axis === "z" ? 1 : 0,
      },
      minimum: axis.minimum,
      maximum: axis.maximum,
    }));
  return (
    current: IAutoMovieQuaternion,
    requested: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const velocity: IAutoMovieVector3 = { ...requested };
    const imaginary: IAutoMovieVector3 = {
      x: current.x,
      y: current.y,
      z: current.z,
    };
    const constraints: IProjectPhysicalJointVelocityConstraint[] = [];
    for (const { read, unit, minimum, maximum } of limited) {
      const component: number = read(imaginary);
      const denominator: number = current.w ** 2 + component ** 2;
      if (denominator < 1e-12) continue;
      const gradient: IAutoMovieVector3 = scale(
        add(
          add(
            scale(unit, current.w ** 2),
            scale(
              cross(imaginary, unit),
              current.w,
            ),
          ),
          scale(imaginary, component),
        ),
        1 / denominator,
      );
      const angle: number = Math.atan2(
        Math.sin(2 * Math.atan2(component, current.w)),
        Math.cos(2 * Math.atan2(component, current.w)),
      );
      constraints.push({
        gradient: {
          x: freeX ? gradient.x : 0,
          y: freeY ? gradient.y : 0,
          z: freeZ ? gradient.z : 0,
        },
        minimum: (minimum - angle) / dt,
        maximum: (maximum - angle) / dt,
      });
    }
    for (let pass: number = 0; pass < 8; pass++) {
      let changed: boolean = false;
      for (const constraint of constraints) {
        const speed: number = dot(
          constraint.gradient,
          velocity,
        );
        const allowed: number = Math.max(
          constraint.minimum,
          Math.min(constraint.maximum, speed),
        );
        if (Math.abs(allowed - speed) < 1e-10) continue;
        const correction: IAutoMovieVector3 = scale(
        constraint.gradient,
        (allowed - speed) /
          dot(constraint.gradient, constraint.gradient),
      );
        velocity.x += correction.x;
        velocity.y += correction.y;
        velocity.z += correction.z;
        changed = true;
      }
      if (!changed) break;
    }
    return velocity;
  };
}
