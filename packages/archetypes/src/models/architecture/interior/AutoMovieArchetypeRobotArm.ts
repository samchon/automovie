import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareRobotArmPart } from "../../../internal/part-templates/interior/declareRobotArmPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { ROBOT_ARM_COLORS } from "../../../internal/robot-arm/ROBOT_ARM_COLORS";
import { ROBOT_ARM_REFERENCE } from "../../../internal/robot-arm/ROBOT_ARM_REFERENCE";
import { ROBOT_ARM_UNITS } from "../../../internal/robot-arm/ROBOT_ARM_UNITS";
import { createRobotArmArchetype } from "../../../internal/robot-arm/createRobotArmArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
    const { detail, ...physical } = params;
    return dressModel(
      createRobotArmArchetype(physical, seed),
      detail,
      FITTING_DETAILS.robotArm,
    );
  }

  /**
   * Places and controls:
   *
   * - `waist`: turns the arm about `+Y` by `waistTurn` either way.
   * - `shoulder`, `elbow` and `wrist`: turn about `+X`; a positive turn
   *   lowers what lies ahead of the axis.
   * - `roll`: turns the hand about its own axis by `rollTurn` either way.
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
   * - `baseDiameter`: the plate on the floor.
   * - `upperArm`: from the shoulder's axis to the elbow's.
   * - `forearm`: from the elbow's axis to the wrist's.
   * - `hand`: from the wrist's axis to the fingers' root.
   * - `armDiameter`: the upper arm; the forearm is thinner.
   * - `fingerLength`: a finger.
   * - `fingerThickness`: a finger along the way it closes.
   * - `jaw`: the clear width between the open fingers.
   * - `waistTurn`, `shoulderTurn`, `elbowTurn`, `wristTurn` and `rollTurn`: how
   *   far each axis turns to either side, degrees, as an arm's maker states it.
   * - `mass`: the whole arm, kilograms.
   *
   * Those of {@link Lesser} follow an estimated share where they are left out.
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
    | "waistTurn"
    | "shoulderTurn"
    | "elbowTurn"
    | "wristTurn"
    | "rollTurn"
    | "mass"
    | Lesser;

  /**
   * The sizes an author may leave to a share of the greater ones, metres:
   *
   * - `plateThickness`: the base plate.
   * - `columnDiameter`: the turning column, as wide as the two joint housings.
   * - `jointDiameter`: the shoulder's and the elbow's housing.
   * - `forearmDiameter` and `handDiameter`: the two thinner links.
   * - `wristLength`: the hand above the axis it turns on.
   * - `gripperHeight`: the beam the fingers run along, the hand's last part.
   * - `fingerWidth`: a finger across the way it closes.
   */
  export type Lesser =
    | "plateThickness"
    | "columnDiameter"
    | "jointDiameter"
    | "forearmDiameter"
    | "handDiameter"
    | "wristLength"
    | "gripperHeight"
    | "fingerWidth";

  /** The measurements, the lesser ones optional. */
  export type IMeasures = Readonly<
    Record<Exclude<Dimension, Lesser>, number> &
      Partial<Record<Lesser, number>>
  >;

  /** Source location, optional scene ID and the measurements. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & IMeasures & {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `robotArm`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * What has a colour of its own:
   *
   * - `links`: the column, the two arms and the hand above its turn.
   * - `joints`: the base plate, the housings, the turning palm and the gripper's beam.
   * - `fingers`: the two fingers.
   */
  export type Colored = "links" | "joints" | "fingers";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> =
    ROBOT_ARM_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ROBOT_ARM_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: IMeasures = ROBOT_ARM_REFERENCE;

  /**
   * What a robot arm part is made to: any size over {@link REFERENCE}. Those of {@link Lesser}
   * follow an estimated share where they are left out.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a robot arm as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under the axis of the waist.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRobotArmPart(params);
  }
}
