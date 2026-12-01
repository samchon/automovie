import type {
  IAutoMovieJointCouplingCrankSlider,
  IAutoMovieJointCouplingRatio,
  IAutoMovieJointCouplingTable,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { AutoMovieEngineMotionPath } from "./AutoMovieEngineMotionPath";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Gears, racks, pulleys, belts, cranks and cams that tie a prop's joints
 * together.
 *
 * Give a returned coupling to the follower's joint, and move only the leader
 * with `AutoMovieEngineMotionProfile`. For a linkage already known as a table
 * use `IAutoMovieJointCouplingTable` itself.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionMechanism {
  /** Two meshing gears. */
  export interface IGear {
    /** The link whose joint drives. */
    leader: string;

    /** The driver's teeth, at least 1. */
    driver: number;

    /** The driven gear's teeth, at least 1. */
    driven: number;

    /** Whether one gear is an internal ring, turning them the same way. */
    internal?: boolean;

    /** The driven value at the driver's 0, degrees; 0 when absent. */
    offset?: number;
  }

  /** A pinion on a rack. */
  export interface IRackPinion {
    /** The link whose joint leads: the pinion or the rack. */
    leader: string;

    /** Which of the two leads. */
    from: "pinion" | "rack";

    /** The pinion's pitch radius, metres, positive. */
    radius: number;

    /** The follower's value at the leader's 0; 0 when absent. */
    offset?: number;
  }

  /** A rope over pulleys between two sliding joints. */
  export interface IPulley {
    /** The link whose joint leads. */
    leader: string;

    /** Rope parts holding the follower over those holding the leader. */
    ratio: number;

    /** The follower's value at the leader's 0, metres; 0 when absent. */
    offset?: number;
  }

  /** Two wheels a belt or chain joins. */
  export interface IBelt {
    /** The link whose joint drives. */
    leader: string;

    /** The driver's radius, metres, positive. */
    driver: number;

    /** The driven wheel's radius, metres, positive. */
    driven: number;

    /** Whether the belt crosses, turning them opposite ways. */
    crossed?: boolean;
  }

  /** A crank, a rod and a slider. */
  export interface ICrankSlider {
    /** The link whose joint turns the crank. */
    leader: string;

    /** The crank's throw, metres, positive. */
    crank: number;

    /** The rod's length, metres. */
    rod: number;

    /** The slider's line from the crank's axis, metres; 0 when absent. */
    offset?: number;

    /** The crank's value where the slider is farthest, degrees; 0 absent. */
    dead?: number;
  }

  /** A part that runs along a path, such as a cam follower or a cable car. */
  export interface IAlong {
    /** The path in the leader's frame. */
    path: AutoMovieEngineMotionPath.IPrepared;

    /** Metres along the path per unit of the leader's value. */
    ratio: number;

    /** Metres along the path at the leader's 0; 0 when absent. */
    offset?: number;
  }

  /** Why a mechanism is refused. */
  export type RefusalKind = "teeth" | "radius" | "ratio" | "rod";

  /**
   * Couples two meshing gears by their teeth.
   *
   * An external pair turns opposite ways. Both joints are in degrees.
   *
   * Follows JoltPhysics 7f019b7, `Jolt/Physics/Constraints/GearConstraint.cpp`,
   * MIT.
   *
   * @param props The gears.
   * @returns The driven joint's coupling, or a refusal: `teeth` (axis `driver`
   *   or `driven`) under 1: give at least one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function gear(
    props: IGear,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionMechanism.gear", [props]);
  }

  /**
   * Couples a pinion, in degrees, and a rack, in metres.
   *
   * Follows JoltPhysics 7f019b7,
   * `Jolt/Physics/Constraints/RackAndPinionConstraint.cpp`, MIT.
   *
   * @param props The pinion and which part leads.
   * @returns The follower's coupling, or a refusal: `radius` (axis `radius`)
   *   not positive: give one that is.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function rackPinion(
    props: IRackPinion,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionMechanism.rackPinion", [props]);
  }

  /**
   * Couples two sliding loads on one rope, so one rises as the other falls.
   *
   * Follows JoltPhysics 7f019b7,
   * `Jolt/Physics/Constraints/PulleyConstraint.cpp`, MIT.
   *
   * @param props The pulley.
   * @returns The follower's coupling, or a refusal: `ratio` (axis `ratio`) not
   *   positive: give one that is.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function pulley(
    props: IPulley,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionMechanism.pulley", [props]);
  }

  /**
   * Couples two wheels on one belt or chain, both in degrees.
   *
   * Follows JoltPhysics 7f019b7, `Jolt/Physics/Constraints/GearConstraint.cpp`,
   * MIT.
   *
   * @param props The wheels.
   * @returns The driven joint's coupling, or a refusal: `radius` (axis `driver`
   *   or `driven`) not positive: give one that is.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function belt(
    props: IBelt,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionMechanism.belt", [props]);
  }

  /**
   * Couples a slider, in metres, to its crank, in degrees, as in an engine or a
   * pump.
   *
   * The slider is 0 at its farthest and negative elsewhere.
   *
   * Follows MuJoCo da8449a, `model/slider_crank/slider_crank.xml`, Apache-2.0.
   *
   * @param props The crank, rod and line.
   * @returns The slider's coupling, or a refusal: `radius` (axis `crank`) not
   *   positive: give one that is; `rod` (axis `rod`) no longer than the crank
   *   and the offset together: lengthen it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function crankSlider(
    props: ICrankSlider,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieJointCouplingCrankSlider>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionMechanism.crankSlider", [props]);
  }

  /**
   * Couples a follower to a turning cam by its lift over one turn.
   *
   * No refusal.
   *
   * Follows JoltPhysics 7f019b7, `Jolt/Physics/Constraints/PathConstraint.cpp`,
   * MIT.
   *
   * @param leader The link whose joint turns the cam.
   * @param lift The follower's value at the cam's turn, 0 to 360 degrees.
   * @param tolerance The greatest error between the table's points, in the
   *   follower's unit.
   * @returns The follower's coupling.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function cam(
    leader: string,
    lift: (degrees: number) => number,
    tolerance: number,
  ): IAutoMovieJointCouplingTable {
    return pendingKernel("AutoMovieEngineMotionMechanism.cam", [
      leader,
      lift,
      tolerance,
    ]);
  }

  /**
   * Places a part along a path by its leader's value, such as a cable car by
   * its winch.
   *
   * For many links on one path use `AutoMovieEngineMotionChain.alongCurve`. No
   * refusal.
   *
   * Follows JoltPhysics 7f019b7, `Jolt/Physics/Constraints/PathConstraint.cpp`,
   * MIT.
   *
   * @param props The path and its ratio.
   * @param value The leader's value, in its joint's unit.
   * @returns The part's frame in the path's frame, metres.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function along(props: IAlong, value: number): IAutoMovieRigidTransform {
    return pendingKernel("AutoMovieEngineMotionMechanism.along", [props, value]);
  }
}
