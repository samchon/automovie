import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineMotionBallistic } from "./AutoMovieEngineMotionBallistic";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

/** Repeated vertical spring-mass hops with ballistic flight. */
export namespace AutoMovieEngineMotionHop {
  /** A body hopping on one spring leg or on legs that move as one. */
  export interface IProps {
    /** Mass in kilograms, positive. */
    mass: number;

    /** Spring stiffness in newtons per metre, positive. */
    stiffness: number;

    /** Rest length from hip to ground in metres, positive. */
    leg: number;

    /** Rise above takeoff in metres, positive. */
    apex: number;

    /** Requested horizontal distance per hop in metres. The vertical model admits zero. */
    distance: number;

    /** Number of hops, a positive integer. */
    count: number;

    /** Ground point in world metres. */
    origin: IAutoMovieVector3;

    /** Requested course direction. The vertical model leaves it unused. */
    direction: IAutoMovieVector3;

    /** Ground height at the fixed plan point. Defaults to the origin's height. */
    ground?: (x: number, z: number) => number;
  }

  /** One hop's stance and flight. */
  export interface IHop {
    /** Bearing interval from touchdown through the instant before takeoff. */
    stance: IAutoMovieMotionInterval;

    /** The flight's instant of maximum height. */
    apex: IAutoMovieMotionTrajectory.IPlanInstant;

    /** The fixed stance contact in world metres. */
    foot: IAutoMovieVector3;

    /** Greatest spring compression in metres. */
    compression: number;

    /** Greatest normal force in newtons. */
    force: number;
  }

  /** A planned run of hops. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Hops in time order, starting at local second zero. */
    hops: readonly IHop[];

    /** Leg length in metres by plan second, at rest length in flight. */
    leg: (t: number) => number;
  }

  /** Why a run is refused. */
  export type RefusalKind =
    | "mass"
    | "stiffness"
    | "leg"
    | "apex"
    | "count"
    | "collapse"
    | "distance";

  /**
   * Prepare hops at one fixed ground point, starting at touchdown at zero.
   *
   * Each hop has one-based touchdown, takeoff and apex events. The last
   * flight ends at the next touchdown with its incoming velocity.
   *
   * Stance follows Heck 2011, "Mathematical modelling of hopping", upward
   * hopping, the vertical specialization of Blickhan 1989.
   * Repeated support and flight follow TOWR d6c6787aba07,
   * `towr/src/monoped_gait_generator.cc`, `SetCombo` and `GetStrideHop` (BSD-3).
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const {
      mass,
      stiffness,
      leg,
      apex,
      count,
      distance,
      origin,
      ground,
    }: IProps = props;
    if (mass <= 0)
      return refuseKernel("mass", "mass", mass, "give a positive mass");
    if (stiffness <= 0)
      return refuseKernel(
        "stiffness",
        "stiffness",
        stiffness,
        "give a positive stiffness",
      );
    if (leg <= 0)
      return refuseKernel("leg", "leg", leg, "give a positive rest length");
    if (apex <= 0)
      return refuseKernel("apex", "apex", apex, "give a positive rise");
    if (!Number.isInteger(count) || count < 1)
      return refuseKernel(
        "count",
        "count",
        count,
        "give a positive integer hop count",
        { minimum: 1, unit: "" },
      );
    if (distance !== 0)
      return refuseKernel(
        "distance",
        "distance",
        distance,
        "set distance to zero for a vertical hop",
        { minimum: 0, maximum: 0, unit: "m" },
      );

    const g: number = AutoMovieEngineGravity.STANDARD;
    // Spring energy at zero length must exceed the touchdown mechanical energy.
    const collapse: number = (2 * mass * g * (leg + apex)) / (leg * leg);
    if (stiffness <= collapse)
      return refuseKernel(
        "collapse",
        "stiffness",
        stiffness,
        "raise stiffness above " + collapse + " N/m",
      );

    const stiffnessPerMass: number = stiffness / mass;
    const omega: number = Math.sqrt(stiffnessPerMass);
    const speed: number = Math.sqrt(2 * g * apex);
    const deflection: number = g / stiffnessPerMass;
    const oscillation: number = Math.hypot(deflection, speed / omega);
    const compression: number = deflection + oscillation;
    const force: number = stiffness * compression;
    const halfStance: number = (Math.PI - Math.atan2(speed, g / omega)) / omega;
    const takeoff: number = 2 * halfStance;
    const rise: number = speed / g;
    const flightDuration: number = 2 * rise;
    const period: number = takeoff + flightDuration;
    const end: number = count * period;
    const foot: IAutoMovieVector3 = {
      ...origin,
      y: ground?.(origin.x, origin.z) ?? origin.y,
    };
    const height: number = foot.y + leg;
    const peakHeight: number = height + apex;
    const motion: ReturnType<typeof prepareVerticalFrame> =
      prepareVerticalFrame(foot.x, foot.z);
    const landing: () => IAutoMovieMotionFrameSample =
      (): IAutoMovieMotionFrameSample => motion(height, -speed, -g);
    const rested: () => IAutoMovieMotionFrameSample =
      (): IAutoMovieMotionFrameSample => motion(height, 0, 0);
    const air: AutoMovieEngineMotionBallistic.IPrepared =
      AutoMovieEngineMotionBallistic.prepare({
        origin: { x: foot.x, y: height, z: foot.z },
        velocity: { x: 0, y: speed, z: 0 },
        gravity: AutoMovieEngineGravity.DOWN,
        radius: 0,
        end: flightDuration,
      });
    const inFlight: (t: number) => IAutoMovieMotionFrameSample = (
      t: number,
    ): IAutoMovieMotionFrameSample => {
      const state: AutoMovieEngineMotionBallistic.IState = air.at(t);
      return motion(state.position.y, state.velocity.y, -g);
    };
    const rate: number = omega * oscillation;
    const stance: (t: number) => IAutoMovieMotionFrameSample = (
      t: number,
    ): IAutoMovieMotionFrameSample => {
      const phase: number = omega * (t - halfStance);
      const compressed: number = deflection + oscillation * Math.cos(phase);
      return motion(
        height - compressed,
        rate * Math.sin(phase),
        stiffnessPerMass * compressed - g,
      );
    };
    const extended: number = leg - deflection;
    const lengthAt: (t: number) => number = (t: number): number =>
      extended - oscillation * Math.cos(omega * (t - halfStance));

    const spans: IStance[] = [];
    const hops: IHop[] = [];
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    for (let index: number = 0; index < count; ++index) {
      const start: number = index * period;
      const span: IAutoMovieMotionInterval = { start, end: start + takeoff };
      const peak: IAutoMovieMotionTrajectory.IPlanInstant = {
        time: span.end + rise,
        label: "apex" + (index + 1),
      };
      spans.push({ ...span, apex: { ...peak } });
      hops.push({
        stance: { ...span },
        apex: peak,
        foot: { ...foot },
        compression,
        force,
      });
      instants.push(
        { time: start, label: "touchdown" + (index + 1) },
        { time: span.end, label: "takeoff" + (index + 1) },
        peak,
      );
    }
    instants.push({ time: end, label: "touchdown" + (count + 1) });
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        count,
        (index: number): number => spans[index]!.start,
      );
    const bearing: (t: number) => IAutoMovieMotionInterval | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(spans);
    return {
      success: true,
      value: {
        start: 0,
        end,
        hops,
        instants,
        at: (t: number): IAutoMovieMotionFrameSample => {
          if (t < 0 || t > end) return rested();
          if (t === end) return landing();
          const span: IStance = spans[firstAfter(t) - 1]!;
          if (t === span.start) return landing();
          if (t === span.apex.time) return motion(peakHeight, 0, -g);
          return t < span.end ? stance(t - span.start) : inFlight(t - span.end);
        },
        leg: (t: number): number => {
          const span: IAutoMovieMotionInterval | undefined = bearing(t);
          return span === undefined || t === span.start
            ? leg
            : lengthAt(t - span.start);
        },
      },
    };
  }
}

/** Private stance and its following flight apex. */
interface IStance extends IAutoMovieMotionInterval {
  apex: IAutoMovieMotionTrajectory.IPlanInstant;
}

/** Prepare a point-mass frame translating on one vertical line. */
function prepareVerticalFrame(
  x: number,
  z: number,
): (
  y: number,
  speed: number,
  acceleration: number,
) => IAutoMovieMotionFrameSample {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  return (
    y: number,
    speed: number,
    acceleration: number,
  ): IAutoMovieMotionFrameSample => ({
    transform: { position: { x, y, z }, rotation: { ...rotation } },
    velocity: { x: 0, y: speed, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    acceleration: { x: 0, y: acceleration, z: 0 },
  });
}
