import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareRobotArmPart } from "../../internal/templates/robot-arm/declareRobotArmPart";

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
  export const COLORS: Readonly<Record<Colored, string>> = {
    links: "#e0861f",
    joints: "#2f3338",
    fingers: "#b9bcc2",
  };

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    shoulderHeight: "m", baseDiameter: "m", upperArm: "m", forearm: "m", hand: "m",
    armDiameter: "m", fingerLength: "m", fingerThickness: "m", jaw: "m",
    plateThickness: "m", columnDiameter: "m", jointDiameter: "m", forearmDiameter: "m",
    handDiameter: "m", wristLength: "m", gripperHeight: "m", fingerWidth: "m",
    waistTurn: "degrees", shoulderTurn: "degrees", elbowTurn: "degrees",
    wristTurn: "degrees", rollTurn: "degrees", mass: "kg",
  };

  /** One layout; its sizes are estimates that an author can state over. */
  export const REFERENCE: IMeasures = {
    shoulderHeight: 0.45,
    baseDiameter: 0.36,
    upperArm: 0.6,
    forearm: 0.55,
    hand: 0.14,
    armDiameter: 0.12,
    fingerLength: 0.08,
    fingerThickness: 0.015,
    jaw: 0.09,
    waistTurn: 170,
    shoulderTurn: 100,
    elbowTurn: 130,
    wristTurn: 110,
    rollTurn: 180,
    mass: 65,
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRobotArmPart(params, { colors: COLORS, reference: REFERENCE, units: UNITS });
  }
}
