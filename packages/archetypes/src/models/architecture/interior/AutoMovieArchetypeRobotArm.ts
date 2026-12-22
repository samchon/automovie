import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { ROBOT_ARM_REFERENCE } from "../../../internal/robot-arm/ROBOT_ARM_REFERENCE";
import { ROBOT_ARM_UNITS } from "../../../internal/robot-arm/ROBOT_ARM_UNITS";
import { createRobotArmArchetype } from "../../../internal/robot-arm/createRobotArmArchetype";

/** Declares an industrial arm with a two-finger gripper. */
export namespace AutoMovieArchetypeRobotArm {
  /**
   * Declare an industrial robot arm on a floor plate: a turning waist,
   * shoulder, elbow and wrist on level axes, a turning hand and two fingers
   * that close together.
   *
   * The origin lies on the floor under the waist's axis, and the arm reaches
   * toward `+Z`. At rest the upper arm stands upright, the forearm lies level
   * and the open hand points down.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRobotArm.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRobotArm.Affordance,
    AutoMovieArchetypeRobotArm.Dimension
  > {
    return createRobotArmArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `waist`: turns the arm about `+Y`, 170 degrees either way.
   * - `shoulder`, `elbow` and `wrist`: turn about `+X`; a positive turn
   *   lowers what lies ahead of the axis.
   * - `roll`: turns the hand about its own axis, 180 degrees either way.
   * - `leftFinger`: closes both fingers, each by half the jaw at most.
   * - `rightFinger`: follows `leftFinger`.
   * - `grip`: the middle between the finger tips, facing down. It rides
   *   `roll`, the link that holds a load.
   */
  export type Affordance = "waist" | "shoulder" | "elbow" | "wrist" | "roll" | "leftFinger" | "rightFinger" | "grip";

  /**
   * The measurements, metres except where stated:
   *
   * - `shoulderHeight`: the shoulder's axis above the floor.
   * - `baseDiameter`: the foot plate and turning column's plate.
   * - `upperArm`: from the shoulder's axis to the elbow's.
   * - `forearm`: from the elbow's axis to the wrist's.
   * - `hand`: from the wrist's axis to the fingers' root.
   * - `armDiameter`: the upper arm; the forearm is thinner.
   * - `fingerLength`: a finger.
   * - `fingerThickness`: a finger along the way it closes.
   * - `jaw`: the clear width between the open fingers.
   * - `mass`: the whole arm, kilograms.
   */
  export type Dimension =
    | "shoulderHeight"
    | "baseDiameter"
    | "upperArm"
    | "forearm"
    | "hand"
    | "armDiameter"
    | "fingerLength"
    | "fingerThickness"
    | "jaw"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `robotArm`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ROBOT_ARM_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    ROBOT_ARM_REFERENCE;
}
