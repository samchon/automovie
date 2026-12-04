import type {
  IAutoMovieJointCoupling,
  IAutoMovieJointCouplingCrankSlider,
  IAutoMovieJointCouplingRatio,
  IAutoMovieJointCouplingTable,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import type { AutoMovieEngineMotionPath } from "./AutoMovieEngineMotionPath";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";
import {
  type MotionKnotSegment,
  selectMotionKnots,
} from "../internal/keyframes/selectMotionKnots";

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
   */
  export function gear(
    props: IGear,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    // Jolt's gear holds w1·a + r w2·b = 0 with r = driven / driver teeth, so
    // the driven turns -driver/driven of the driver; an internal ring's axis
    // turns the same way (JoltPhysics 7f019b7,
    // Jolt/Physics/Constraints/GearConstraint.h `SetRatio`,
    // ConstraintPart/GearConstraintPart.h).
    if (props.driver < 1)
      return refuseKernel(
        "teeth",
        "driver",
        props.driver,
        "give at least one tooth",
        { minimum: 1, unit: "teeth" },
      );
    if (props.driven < 1)
      return refuseKernel(
        "teeth",
        "driven",
        props.driven,
        "give at least one tooth",
        { minimum: 1, unit: "teeth" },
      );
    return {
      success: true,
      value: {
        type: "ratio",
        leader: props.leader,
        ratio:
          ((props.internal === true ? 1 : -1) * props.driver) / props.driven,
        offset: props.offset ?? 0,
      },
    };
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
   */
  export function rackPinion(
    props: IRackPinion,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    // Jolt's rack and pinion holds θ = r d, with r = 2π / (the rack's travel
    // per pinion turn), which is one over the pitch radius: the rack moves
    // R θ, θ in radians (JoltPhysics 7f019b7,
    // Jolt/Physics/Constraints/RackAndPinionConstraint.h `SetRatio`,
    // ConstraintPart/RackAndPinionConstraintPart.h).
    if (props.radius <= 0)
      return refuseKernel(
        "radius",
        "radius",
        props.radius,
        "give a positive pitch radius",
        { minimum: 0, unit: "m" },
      );
    const metresPerDegree: number = (props.radius * Math.PI) / 180;
    return {
      success: true,
      value: {
        type: "ratio",
        leader: props.leader,
        ratio:
          props.from === "pinion" ? metresPerDegree : 1 / metresPerDegree,
        offset: props.offset ?? 0,
      },
    };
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
   */
  export function pulley(
    props: IPulley,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    // Jolt's pulley holds L1 + r L2 constant, so the follower's segment
    // changes by -1/r of the leader's (JoltPhysics 7f019b7,
    // Jolt/Physics/Constraints/PulleyConstraint.h).
    if (props.ratio <= 0)
      return refuseKernel(
        "ratio",
        "ratio",
        props.ratio,
        "give a positive ratio of rope parts",
        { minimum: 0, unit: "" },
      );
    return {
      success: true,
      value: {
        type: "ratio",
        leader: props.leader,
        ratio: -1 / props.ratio,
        offset: props.offset ?? 0,
      },
    };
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
   */
  export function belt(
    props: IBelt,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieJointCouplingRatio>
    | IAutoMovieEngineRefusal<RefusalKind> {
    // A belt moves both rims at one speed, ω1 r1 = ω2 r2: the gear relation
    // of JoltPhysics 7f019b7, Jolt/Physics/Constraints/GearConstraint.h, with
    // radii for teeth. An open belt turns both wheels the same way, a crossed
    // one opposite ways.
    if (props.driver <= 0)
      return refuseKernel(
        "radius",
        "driver",
        props.driver,
        "give a positive radius",
        { minimum: 0, unit: "m" },
      );
    if (props.driven <= 0)
      return refuseKernel(
        "radius",
        "driven",
        props.driven,
        "give a positive radius",
        { minimum: 0, unit: "m" },
      );
    return {
      success: true,
      value: {
        type: "ratio",
        leader: props.leader,
        ratio:
          ((props.crossed === true ? -1 : 1) * props.driver) / props.driven,
      },
    };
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
   */
  export function crankSlider(
    props: ICrankSlider,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieJointCouplingCrankSlider>
    | IAutoMovieEngineRefusal<RefusalKind> {
    if (props.crank <= 0)
      return refuseKernel(
        "radius",
        "crank",
        props.crank,
        "give a positive throw",
        { minimum: 0, unit: "m" },
      );
    const least: number = props.crank + Math.abs(props.offset ?? 0);
    if (props.rod <= least)
      return refuseKernel(
        "rod",
        "rod",
        props.rod,
        "lengthen the rod past the crank and the offset together",
        { minimum: least, unit: "m" },
      );
    return {
      success: true,
      value: {
        type: "crankSlider",
        leader: props.leader,
        crank: props.crank,
        rod: props.rod,
        offset: props.offset ?? 0,
        dead: props.dead ?? 0,
      },
    };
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
   */
  export function cam(
    leader: string,
    lift: (degrees: number) => number,
    tolerance: number,
  ): IAutoMovieJointCouplingTable {
    // The lift is read on a grid at the film's angle resolution over one
    // turn, and the table keeps only the knots its linear interpolation
    // needs to stay within the tolerance at every grid sample
    // (Ramer-Douglas-Peucker subdivision as AutoKnots, Vitenti et al. 2024,
    // asks, through selectMotionKnots).
    const count: number =
      Math.round(360 / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE) + 1;
    const degrees: number[] = [];
    const values: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      const turn: number = (360 * i) / (count - 1);
      degrees.push(turn);
      values.push(lift(turn));
    }
    const knots: number[] = selectMotionKnots(
      count,
      [],
      (from: number, to: number): MotionKnotSegment => {
        const span: number = to - from;
        const base: number = values[from]!;
        const rise: number = values[to]! - base;
        return (sample: number): number => {
          const u: number = (sample - from) / span;
          return Math.abs(values[sample]! - (base + u * rise)) / tolerance;
        };
      },
    );
    return {
      type: "table",
      leader,
      points: knots.map(
        (knot: number): IAutoMovieJointCoupling.IPoint => ({
          leader: degrees[knot]!,
          follower: values[knot]!,
        }),
      ),
    };
  }

  /**
   * Prepares the placing of a part along a path by its leader's value, such as a
   * cable car by its winch.
   *
   * For many links on one path use `AutoMovieEngineMotionChain.alongCurve`. No
   * refusal.
   *
   * Follows JoltPhysics 7f019b7, `Jolt/Physics/Constraints/PathConstraint.cpp`,
   * MIT.
   *
   * @param props The path and its ratio.
   * @returns The reader of the leader's value, in its joint's unit: the part's
   *   frame in the path's frame, metres.
   */
  export function prepareAlong(
    props: IAlong,
  ): (value: number) => IAutoMovieRigidTransform {
    // Jolt's path constraint holds the body at a path fraction; here the
    // fraction is the leader's value scaled to metres of arc length
    // (JoltPhysics 7f019b7, Jolt/Physics/Constraints/PathConstraint.cpp).
    const { path, ratio }: IAlong = props;
    const offset: number = props.offset ?? 0;
    return (value: number): IAutoMovieRigidTransform => {
      const sample: AutoMovieEngineMotionPath.ISample = path.at(
        offset + ratio * value,
      );
      return { position: sample.point, rotation: sample.rotation };
    };
  }
}
