import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import {
  type IVerticalHopStance,
  prepareVerticalHopStance,
} from "./internal/prepareVerticalHopStance";
import { refuseKernel } from "./internal/refuseKernel";

/** Repeated vertical spring-mass hops with ballistic flight. */
export namespace AutoMovieEngineMotionHop {
  /** A body hopping on one spring leg or on legs that move as one. */
  export interface IProps {
    /** Finite positive mass in kilograms. */
    mass: number;

    /** Finite positive spring stiffness in newtons per metre. */
    stiffness: number;

    /** Finite positive rest length from the body point to support in metres. */
    leg: number;

    /** Finite positive rise above takeoff in metres. */
    apex: number;

    /** Horizontal distance per hop in metres. Supply zero for fixed support. */
    distance: number;

    /** Number of hops, a positive safe integer. */
    count: number;

    /** Support point in world metres. A ground reader overrides its Y coordinate. */
    origin: IAutoMovieVector3;

    /** Course direction in world axes. Unused for fixed support. */
    direction: IAutoMovieVector3;

    /** Finite world Y in metres, read once at origin X and Z during preparation. */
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

    /** Greatest upward spring force in newtons. */
    force: number;
  }

  /** Body frame and spring length at the same plan second. */
  export interface ISample {
    /** Moving body in the world frame, with its velocity and acceleration. */
    frame: IAutoMovieMotionFrameSample;

    /** Spring length in metres. Flight holds the rest length. */
    leg: number;
  }

  /** A planned run of hops. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Hops in time order, starting at local second zero. */
    hops: readonly IHop[];

    /** Spring length in metres at plan second t. Flight holds the rest length. */
    leg: (t: number) => number;

    /** Read the body frame and spring length together with one phase lookup. */
    sample: (t: number) => ISample;
  }

  /** Why a run is refused. */
  export type RefusalKind =
    | "mass"
    | "stiffness"
    | "leg"
    | "apex"
    | "count"
    | "collapse"
    | "distance"
    | "origin"
    | "ground"
    | "range";

  /**
   * Prepare vertical spring-mass hops from an incoming touchdown at zero.
   *
   * A single spring carries the point mass on the world Y axis. Its rest length
   * sets touchdown and takeoff height above the support. Ground defaults to
   * origin.y. Supply stiffness high enough to keep the spring above zero
   * length at peak compression.
   *
   * Each stance includes touchdown and excludes takeoff. The plan publishes
   * one-based touchdown, takeoff and apex events, including a terminal
   * touchdown with incoming velocity. Reads beyond either bound or at NaN
   * hold the pose at rest. One prepared stance and projectile are reused
   * across hops. Preparation stores three events per hop and the final
   * touchdown. Each read searches the hop starts and evaluates one phase.
   *
   * Traveling hops require an inclined spring and a touchdown placement law.
   *
   * @see {@link https://doi.org/10.1016/0021-9290(89)90224-8 | Blickhan's spring-mass model}
   * @see {@link https://staff.fnwi.uva.nl/a.j.p.heck/Research/art/ICTMT10_1.pdf | Heck and Uylings' vertical solution}
   * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07/towr/src/monoped_gait_generator.cc | TOWR's repeated support and flight}
   * @see {@link AutoMovieEngineAir.prepareProjectile} for the gravity-only flight.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { mass, stiffness, leg, apex, count, distance, origin, ground }: IProps =
      props;
    if (!Number.isFinite(mass) || mass <= 0)
      return refuseKernel("mass", "mass", mass, "give a finite positive mass");
    if (!Number.isFinite(stiffness) || stiffness <= 0)
      return refuseKernel(
        "stiffness",
        "stiffness",
        stiffness,
        "give a finite positive stiffness",
      );
    if (!Number.isFinite(leg) || leg <= 0)
      return refuseKernel(
        "leg",
        "leg",
        leg,
        "give a finite positive rest length",
      );
    if (!Number.isFinite(apex) || apex <= 0)
      return refuseKernel("apex", "apex", apex, "give a finite positive rise");
    if (!Number.isSafeInteger(count) || count < 1)
      return refuseKernel(
        "count",
        "count",
        count,
        "give a positive safe integer hop count",
        { minimum: 1, maximum: Number.MAX_SAFE_INTEGER, unit: "" },
      );
    if (distance !== 0)
      return refuseKernel(
        "distance",
        "distance",
        distance,
        "set distance to zero for a vertical hop",
        { minimum: 0, maximum: 0, unit: "m" },
      );
    for (const axis of ["x", "z"] as const)
      if (!Number.isFinite(origin[axis]))
        return refuseKernel(
          "origin",
          "origin." + axis,
          origin[axis],
          "give a finite horizontal support coordinate",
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
    if (!Number.isFinite(stiffnessPerMass) || stiffnessPerMass <= 0)
      return refuseKernel(
        "range",
        "stiffness / mass",
        stiffnessPerMass,
        "choose a finite positive spring stiffness per unit mass",
      );
    const speed: number = Math.sqrt(2 * g * apex);
    if (!Number.isFinite(speed))
      return refuseKernel("range", "apex", apex, "reduce the takeoff rise");
    const stance: IVerticalHopStance = prepareVerticalHopStance(
      stiffnessPerMass,
      speed,
      g,
    );
    const compression: number = stance.compression;
    if (!(compression < leg))
      return refuseKernel(
        "collapse",
        "compression",
        compression,
        "choose a longer leg or a stiffer spring",
      );
    const force: number = stiffness * compression;
    if (!Number.isFinite(force))
      return refuseKernel(
        "range",
        "force",
        force,
        "reduce the peak spring force",
      );
    const rise: number = speed / g;
    const period: number = stance.end + 2 * rise;
    const end: number = count * period;
    const groundY: number =
      ground === undefined ? origin.y : ground(origin.x, origin.z);
    if (!Number.isFinite(groundY))
      return ground === undefined
        ? refuseKernel(
            "origin",
            "origin.y",
            groundY,
            "give a finite support height",
          )
        : refuseKernel(
            "ground",
            "ground",
            groundY,
            "return a finite support height",
          );
    const foot: IAutoMovieVector3 = { ...origin, y: groundY };
    const height: number = foot.y + leg;
    const peakHeight: number = height + apex;
    if (!Number.isFinite(peakHeight))
      return refuseKernel(
        "range",
        "height",
        peakHeight,
        "give a finite apex height",
      );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    function frame(
      position: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
      acceleration: IAutoMovieVector3,
    ): IAutoMovieMotionFrameSample {
      return {
        transform: { position, rotation: { ...rotation } },
        velocity,
        angularVelocity: { x: 0, y: 0, z: 0 },
        acceleration,
      };
    }
    function verticalFrame(
      y: number,
      vy: number,
      ay: number,
    ): IAutoMovieMotionFrameSample {
      return frame(
        { x: foot.x, y, z: foot.z },
        { x: 0, y: vy, z: 0 },
        { x: 0, y: ay, z: 0 },
      );
    }
    const inAir: (t: number) => IAutoMovieProjectileState =
      AutoMovieEngineAir.prepareProjectile({
        origin: { x: foot.x, y: height, z: foot.z },
        velocity: { x: 0, y: speed, z: 0 },
        gravity: AutoMovieEngineGravity.DOWN,
      });

    const spans: IStance[] = [];
    const hops: IHop[] = [];
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    for (let index: number = 0; index < count; ++index) {
      const start: number = index * period;
      const span: IAutoMovieMotionInterval = { start, end: start + stance.end };
      const peak: IAutoMovieMotionTrajectory.IPlanInstant = {
        time: span.end + rise,
        label: "apex" + (index + 1),
      };
      spans.push({ ...span, apexTime: peak.time });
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
    function readFrame<T>(
      t: number,
      read: (body: IAutoMovieMotionFrameSample, compressed: number) => T,
    ): T {
      if (!(0 <= t && t <= end)) return read(verticalFrame(height, 0, 0), 0);
      if (t === end) return read(verticalFrame(height, -speed, -g), 0);
      const span: IStance = spans[firstAfter(t) - 1]!;
      if (t === span.start) return read(verticalFrame(height, -speed, -g), 0);
      if (t < span.end) {
        const sinceTouchdown: number = t - span.start;
        const untilTakeoff: number = span.end - t;
        const compressed: number = stance.compressionAt(
          sinceTouchdown,
          untilTakeoff,
        );
        return read(
          verticalFrame(
            height - compressed,
            stance.velocityAt(sinceTouchdown, untilTakeoff),
            stiffnessPerMass * compressed - g,
          ),
          compressed,
        );
      }
      if (t === span.apexTime) return read(verticalFrame(peakHeight, 0, -g), 0);
      const state: IAutoMovieProjectileState = inAir(t - span.end);
      return read(
        frame(state.position, state.velocity, {
          ...AutoMovieEngineGravity.DOWN,
        }),
        0,
      );
    }
    function bodyOnly(
      body: IAutoMovieMotionFrameSample,
    ): IAutoMovieMotionFrameSample {
      return body;
    }
    function bodyAndLeg(
      body: IAutoMovieMotionFrameSample,
      compressed: number,
    ): ISample {
      return { frame: body, leg: leg - compressed };
    }
    return {
      success: true,
      value: {
        start: 0,
        end,
        hops,
        instants,
        at: (t: number): IAutoMovieMotionFrameSample => readFrame(t, bodyOnly),
        leg: (t: number): number => {
          const span: IStance | undefined = spans[firstAfter(t) - 1];
          return span !== undefined && span.start < t && t < span.end
            ? leg - stance.compressionAt(t - span.start, span.end - t)
            : leg;
        },
        sample: (t: number): ISample => readFrame(t, bodyAndLeg),
      },
    };
  }
}

/** Private stance and its following flight apex. */
interface IStance extends IAutoMovieMotionInterval {
  apexTime: number;
}
