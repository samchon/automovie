import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareRobotArmPart } from "../../internal/templates/robot-arm/declareRobotArmPart";
import { ROBOT_ARM_CONSTANTS } from "../../internal/templates/robot-arm/ROBOT_ARM_CONSTANTS";

/** Declares an industrial arm with a two-finger gripper. */
export namespace AutoMovieArchetypeRobotArm {
  /**
   * Places and controls: `waist` turns the arm about `+Y`; `shoulder`, `elbow`
   * and `wrist` turn about `+X`; `roll` turns the hand about its own axis;
   * `leftFinger` closes both fingers and `rightFinger` follows it; `grip` is the
   * middle between the finger tips, facing down on `roll`.
   */
  export type Affordance =
    | "waist" | "shoulder" | "elbow" | "wrist" | "roll"
    | "leftFinger" | "rightFinger" | "grip";

  /** Sizes estimated as a share of the greater ones when their author leaves them out. */
  export type Lesser =
    | "plateThickness" | "columnDiameter" | "jointDiameter" | "forearmDiameter"
    | "handDiameter" | "wristLength" | "gripperHeight" | "fingerWidth";

  /** The measurements, metres except where stated. */
  export type Dimension =
    | "shoulderHeight" | "baseDiameter" | "upperArm" | "forearm" | "hand"
    | "armDiameter" | "fingerLength" | "fingerThickness" | "jaw"
    | "waistTurn" | "shoulderTurn" | "elbowTurn" | "wristTurn" | "rollTurn"
    | "mass" | Lesser;

  /** The measurements, the lesser ones optional. */
  export type IMeasures = Readonly<
    Record<Exclude<Dimension, Lesser>, number> & Partial<Record<Lesser, number>>
  >;

  /** What has a colour of its own: links, joints and fingers. */
  export type Colored = "links" | "joints" | "fingers";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = ROBOT_ARM_CONSTANTS.colors;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ROBOT_ARM_CONSTANTS.units;

  /** One layout; its sizes are estimates that an author can state over. */
  export const REFERENCE: IMeasures = ROBOT_ARM_CONSTANTS.reference;

  /** Sizes and making over {@link REFERENCE}, plus colours and drawings. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Its mass, kilograms. */
    readonly mass?: number;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare an industrial robot arm as a reusable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRobotArmPart(params);
  }
}
