import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineEllipticFunctions } from "../math/AutoMovieEngineEllipticFunctions";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineMotionBallistic } from "./AutoMovieEngineMotionBallistic";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

/** Point-mass travel between overhead holds. */
export namespace AutoMovieEngineMotionBrachiation {
  /** Overhead course and arm length. */
  export interface IProps {
    /** At least two level points in world metres, ordered by a repeated displacement. */
    holds: readonly IAutoMovieVector3[];

    /** Arm length from hold to centre of mass in metres, positive. */
    arm: number;

    /** Fly between holds or transfer at rest while bearing continuously. */
    mode: "ricochetal" | "continuous";

    /** Swing endpoint angle from hanging, in degrees, strictly between 0 and 90. */
    angle: number;
  }

  /** A bearing interval, starting at grasp and ending at release. */
  export interface IHold extends IAutoMovieMotionInterval {
    /** Zero-based hold index. The terminal hold has no release. */
    hold: number;
  }

  /** A plan beginning at the first grasp and ending at the last grasp. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Half-open bearing intervals in order, with an open-ended terminal hold. */
    holds: readonly IHold[];

    /** Flights on the plan clock from release to grasp. Empty for continuous contact. */
    flights: readonly IFlight[];
  }

  /** A flight's half-open interval on the plan clock. */
  export type IFlight = IAutoMovieMotionInterval;

  /** Why a travel is refused. */
  export type RefusalKind = "holds" | "arm" | "angle" | "mode" | "reach";

  /**
   * Prepare a straight, level course with equally spaced holds.
   *
   * The point mass swings from the negative to the positive endpoint angle
   * at each hold. Ricochetal spacing exceeds `2 * arm * sin(angle)` and the
   * intervening flight is tangent to both swings. Continuous contact requires
   * that spacing within roundoff, below twice the arm length. Each swing then
   * lasts half a pendulum period and transfers at zero speed. Its release and
   * the next grasp share one second, owned by the incoming hold.
   *
   * The first displacement sets the course direction and ricochetal timing.
   * Adjacent displacements may differ by coordinate roundoff within film
   * refinement. Each swing uses its authored hold. World placement must
   * preserve a positive flight gap or keep a continuous transfer within film
   * refinement. Samples use world metres and seconds with identity rotation.
   * Reads outside the plan hold its endpoints at rest.
   *
   * Bertram et al. (1999), doi:10.1242/jeb.202.19.2609, Fig. 1 and Eqs. 1–5.
   *
   * @param props The authored holds, arm length, transfer mode and endpoint angle.
   * @returns The prepared course, or a refusal for the hold geometry, arm length,
   *   angle, continuous spacing (`mode`), or insufficient flight span (`reach`).
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { holds, arm, angle, mode }: IProps = props;
    if (holds.length < 2)
      return refuseKernel(
        "holds",
        "holds",
        holds.length,
        "give at least two holds",
        { minimum: 2, unit: "" },
      );
    if (arm <= 0)
      return refuseKernel("arm", "arm", arm, "give a positive arm length");
    if (angle <= 0 || angle >= 90)
      return refuseKernel(
        "angle",
        "angle",
        angle,
        "choose an angle strictly between 0 and 90 degrees",
      );
    const first: IAutoMovieVector3 = holds[0]!;
    const second: IAutoMovieVector3 = holds[1]!;
    const stepX: number = second.x - first.x;
    const stepZ: number = second.z - first.z;
    const spacing: number = Math.hypot(stepX, stepZ);
    const radians: number = angle * (Math.PI / 180);
    const sine: number = Math.sin(radians);
    const cosine: number = Math.cos(radians);
    const reach: number = arm * sine;
    const swingSpan: number = 2 * reach;
    const flightGap: number = spacing - swingSpan;
    const reachFix: string =
      "space the holds farther than " + swingSpan + " m or reduce the angle";
    if (mode === "ricochetal" && flightGap <= 0)
      return refuseKernel("reach", "holds[1]", spacing, reachFix);
    const stepRoundoffX: number = displacementRoundoff(
      first.x,
      second.x,
      stepX,
    );
    const stepRoundoffZ: number = displacementRoundoff(
      first.z,
      second.z,
      stepZ,
    );
    if (mode === "continuous") {
      if (spacing <= 0 || spacing >= 2 * arm)
        return refuseKernel(
          "mode",
          "holds[1]",
          spacing,
          "give distinct holds less than twice the arm length apart",
        );
      const gap: number = Math.abs(flightGap);
      const roundoff: number =
        Math.hypot(stepRoundoffX, stepRoundoffZ) +
        displacementRoundoff(swingSpan, spacing, flightGap);
      if (
        gap > AutoMovieEngineFilmTolerance.REFINEMENT ||
        gap > roundoff
      )
        return refuseKernel(
          "mode",
          "holds[1]",
          spacing,
          "match the spacing to twice the horizontal arm reach at the endpoint angle",
        );
    }
    const horizontal: IAutoMovieVector3 = {
      x: stepX / spacing,
      y: 0,
      z: stepZ / spacing,
    };
    const offsetX: number = reach * horizontal.x;
    const offsetZ: number = reach * horizontal.z;
    let previous: IAutoMovieVector3 = first;
    for (let index: number = 1; index < holds.length; ++index) {
      const hold: IAutoMovieVector3 = holds[index]!;
      if (hold.y !== first.y)
        return refuseKernel(
          "holds",
          "holds[" + index + "]",
          Math.abs(hold.y - first.y),
          "give level holds",
          { maximum: 0, unit: "m" },
        );
      if (index > 1) {
        const x: number = hold.x - previous.x;
        const z: number = hold.z - previous.z;
        const errorX: number = Math.abs(x - stepX);
        const errorZ: number = Math.abs(z - stepZ);
        if (errorX !== 0 || errorZ !== 0) {
          const error: number = Math.hypot(errorX, errorZ);
          const across: number = x * horizontal.x + z * horizontal.z;
          if (
            (mode === "continuous" && across <= 0) ||
            error > AutoMovieEngineFilmTolerance.REFINEMENT ||
            errorX > stepRoundoffX + displacementRoundoff(previous.x, hold.x, x) ||
            errorZ > stepRoundoffZ + displacementRoundoff(previous.z, hold.z, z)
          )
            return refuseKernel(
              "holds",
              "holds[" + index + "]",
              error,
              "give collinear holds with equal spacing",
            );
          if (mode === "ricochetal" && across <= swingSpan)
            return refuseKernel(
              "reach",
              "holds[" + index + "]",
              across,
              reachFix,
            );
        }
      }
      const placedX: number = hold.x - offsetX - (previous.x + offsetX);
      const placedZ: number = hold.z - offsetZ - (previous.z + offsetZ);
      if (mode === "ricochetal") {
        const placedGap: number =
          placedX * horizontal.x + placedZ * horizontal.z;
        if (placedGap <= 0)
          return refuseKernel(
            "holds",
            "holds[" + index + "]",
            placedGap,
            "place the course nearer the world origin or increase the flight span",
          );
      } else {
        const error: number = Math.hypot(placedX, placedZ);
        if (error > AutoMovieEngineFilmTolerance.REFINEMENT)
          return refuseKernel(
            "holds",
            "holds[" + index + "]",
            error,
            "place the course nearer the world origin or match the spacing to the swing",
            { maximum: AutoMovieEngineFilmTolerance.REFINEMENT, unit: "m" },
          );
      }
      previous = hold;
    }

    const verticalDrop: number = arm * cosine;
    // Equal-height endpoints are separated by D - 2 L sin(angle). Newtonian
    // flight over that distance fixes the tangent speed (Bertram Fig. 1B).
    const flightSpeed: number =
      mode === "continuous"
        ? 0
        : Math.sqrt(
            (AutoMovieEngineGravity.STANDARD * flightGap) / (2 * sine * cosine),
          );
    const swing: ICoursePhase = prepareSwing(arm, radians, flightSpeed / arm);
    const flight: ICoursePhase | null =
      mode === "continuous"
        ? null
        : prepareFlight(
            reach,
            verticalDrop,
            flightSpeed * cosine,
            flightSpeed * sine,
          );
    const place: ReturnType<typeof prepareCourseFrame> =
      prepareCourseFrame(horizontal);
    const segments: ISegment[] = [];
    const spans: IHold[] = [];
    const flights: IFlight[] = [];
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    let start: number = 0;
    for (let index: number = 0; index < holds.length - 1; ++index) {
      const release: number = start + swing.end;
      const frame: ReturnType<typeof place> = place(holds[index]!);
      segments.push(prepareSegment(start, frame, swing.at));
      spans.push({ hold: index, start, end: release });
      instants.push(
        { time: start, label: "grasp" + (index + 1) },
        { time: release, label: "release" + (index + 1) },
      );
      start = release;
      if (flight !== null) {
        segments.push(prepareSegment(release, frame, flight.at));
        start += flight.end;
        flights.push({ start: release, end: start });
      }
    }
    const end: number = start;
    spans.push({ hold: holds.length - 1, start: end, end: Infinity });
    instants.push({ time: end, label: "grasp" + holds.length });
    const initial: ReturnType<typeof place> = place(first);
    const final: ReturnType<typeof place> = place(holds[holds.length - 1]!);
    const incoming: ICourseSample = swing.at(0);
    const held: ICourseSample = {
      x: -reach,
      y: -verticalDrop,
      vx: 0,
      vy: 0,
      ax: 0,
      ay: 0,
    };
    const before: IAutoMovieMotionFrameSample = initial(held);
    const after: IAutoMovieMotionFrameSample = final(held);
    const terminal: IAutoMovieMotionFrameSample = final(incoming);
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        segments.length,
        (index: number): number => segments[index]!.start,
      );
    return {
      success: true,
      value: {
        start: 0,
        end,
        holds: spans,
        flights,
        instants,
        at: (t: number): IAutoMovieMotionFrameSample => {
          if (t < 0) return copyFrame(before);
          if (t > end) return copyFrame(after);
          if (t === end) return copyFrame(terminal);
          return segments[firstAfter(t) - 1]!.at(t);
        },
      },
    };
  }
}

/**
 * Bound binary64 roundoff in two authored coordinates and their difference.
 *
 * Goldberg 1991, "Relative Error and Ulps": for round-to-nearest the
 * unit roundoff is EPSILON / 2. EPSILON bounds each error using its rounded
 * magnitude and leaves room for rounding in the bound and comparison.
 */
function displacementRoundoff(from: number, to: number, delta: number): number {
  return (
    Number.EPSILON * Math.abs(from) +
    Number.EPSILON * Math.abs(to) +
    Number.EPSILON * Math.abs(delta)
  );
}

/** Position and rates in the vertical plane through the holds. */
interface ICourseSample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
}

/** A swing or flight on its own clock. */
interface ICoursePhase {
  end: number;
  at: (t: number) => ICourseSample;
}

/** One placed phase on the plan clock. */
interface ISegment {
  start: number;
  at: (t: number) => IAutoMovieMotionFrameSample;
}

/** Prepare phase placement before its time is read. */
function prepareSegment(
  start: number,
  frame: (sample: ICourseSample) => IAutoMovieMotionFrameSample,
  at: (t: number) => ICourseSample,
): ISegment {
  return {
    start,
    at: (t: number): IAutoMovieMotionFrameSample => frame(at(t - start)),
  };
}

/**
 * Prepare a symmetric pendulum arc from its endpoint speed and angle.
 *
 * With zero endpoint speed, the endpoint phase is the turning point K(m).
 * Otherwise invert the requested endpoint angle on the forward arc.
 * NIST DLMF 22.19.2, 22.19.3 and 22.17 give libration and reciprocal modulus.
 */
function prepareSwing(
  arm: number,
  angle: number,
  incomingRate: number,
): ICoursePhase {
  const omegaSquared: number = AutoMovieEngineGravity.STANDARD / arm;
  const omega: number = Math.sqrt(omegaSquared);
  const halfSine: number = Math.sin(angle / 2);
  const energy: number = halfSine ** 2 + (incomingRate / (2 * omega)) ** 2;
  const startsAtRest: boolean = incomingRate === 0;
  const k: number = startsAtRest ? halfSine : Math.sqrt(Math.min(1, energy));
  const parameter: number = Math.min(energy, 1 / energy);
  const phaseRate: number = omega * Math.sqrt(Math.max(1, energy));
  const jacobi: (u: number) => AutoMovieEngineEllipticFunctions.IJacobi =
    AutoMovieEngineEllipticFunctions.prepareJacobi(parameter);
  const halfPhase: number = startsAtRest
    ? AutoMovieEngineEllipticFunctions.firstKind(1 - parameter)
    : resolveSwingEndpointPhase(
        arm,
        parameter,
        Math.min(1, halfSine / k),
        jacobi,
      );
  const end: number = (2 * halfPhase) / phaseRate;
  const fromAngle: (theta: number, rate: number) => ICourseSample =
    preparePendulumFrame(arm, omegaSquared);
  const ready: ICourseSample = fromAngle(-angle, incomingRate);
  const angularScale: number = 2 * k * phaseRate;
  const librates: boolean = energy <= 1;
  return {
    end,
    at: (t: number): ICourseSample => {
      if (t === 0) return ready;
      const sample: AutoMovieEngineEllipticFunctions.IJacobi = jacobi(
        t * phaseRate - halfPhase,
      );
      const theta: number = 2 * Math.asin(k * sample.sn);
      const rate: number = angularScale * (librates ? sample.cn : sample.dn);
      return fromAngle(theta, rate);
    },
  };
}

/** Find the endpoint phase for a swing with nonzero tangent speed. */
function resolveSwingEndpointPhase(
  arm: number,
  parameter: number,
  target: number,
  jacobi: (u: number) => AutoMovieEngineEllipticFunctions.IJacobi,
): number {
  // The incomplete elliptic integral of the first kind is bounded by its
  // amplitude times the integrand at the endpoint, and by the complete integral.
  const high: number = Math.min(
    AutoMovieEngineEllipticFunctions.firstKind(1 - parameter),
    Math.asin(target) / Math.sqrt(1 - parameter * target * target),
  );
  const bracket: AutoMovieEngineMath.IBracketedCrossingResult =
    AutoMovieEngineMath.bracketedCrossing({
      f: (u: number): number => jacobi(u).sn - target,
      past: (residual: number): boolean => residual >= 0,
      low: 0,
      high,
      // The angle derivative with respect to this phase is at most two.
      tolerance:
        Math.min(
          AutoMovieEngineFilmTolerance.REFINEMENT / arm,
          AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * (Math.PI / 180),
        ) / 2,
    });
  return (bracket.low + bracket.high) / 2;
}

/** Read a prepared ballistic arc in the vertical course plane. */
function prepareFlight(
  reach: number,
  drop: number,
  across: number,
  up: number,
): ICoursePhase {
  const ay: number = -AutoMovieEngineGravity.STANDARD;
  const end: number = (2 * up) / -ay;
  const flight: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin: { x: reach, y: -drop, z: 0 },
      velocity: { x: across, y: up, z: 0 },
      gravity: AutoMovieEngineGravity.DOWN,
      radius: 0,
      end,
    });
  return {
    end,
    at: (t: number): ICourseSample => {
      const state: AutoMovieEngineMotionBallistic.IState = flight.at(t);
      return {
        x: state.position.x,
        y: state.position.y,
        vx: state.velocity.x,
        vy: state.velocity.y,
        ax: 0,
        ay,
      };
    },
  };
}

/** Differentiate the point on the swing circle using the pendulum equation. */
function preparePendulumFrame(
  arm: number,
  omegaSquared: number,
): (theta: number, rate: number) => ICourseSample {
  return (theta: number, rate: number): ICourseSample => {
    const sine: number = Math.sin(theta);
    const cosine: number = Math.cos(theta);
    const angularAcceleration: number = -omegaSquared * sine;
    const radial: number = arm * rate * rate;
    const tangent: number = arm * angularAcceleration;
    const speed: number = arm * rate;
    return {
      x: arm * sine,
      y: -arm * cosine,
      vx: speed * cosine,
      vy: speed * sine,
      ax: tangent * cosine - radial * sine,
      ay: tangent * sine + radial * cosine,
    };
  };
}

/** Place prepared plane samples in world axes. */
function prepareCourseFrame(
  across: IAutoMovieVector3,
): (
  hold: IAutoMovieVector3,
) => (sample: ICourseSample) => IAutoMovieMotionFrameSample {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const { x, z }: IAutoMovieVector3 = across;
  return (
    hold: IAutoMovieVector3,
  ): ((sample: ICourseSample) => IAutoMovieMotionFrameSample) => {
    const { x: px, y: py, z: pz }: IAutoMovieVector3 = hold;
    return (sample: ICourseSample): IAutoMovieMotionFrameSample => ({
      transform: {
        position: {
          x: px + sample.x * x,
          y: py + sample.y,
          z: pz + sample.x * z,
        },
        rotation: { ...rotation },
      },
      velocity: { x: sample.vx * x, y: sample.vy, z: sample.vx * z },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: sample.ax * x, y: sample.ay, z: sample.ax * z },
    });
  };
}

/** Return a fresh frame from a prepared endpoint. */
function copyFrame(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: { ...sample.transform.position },
      rotation: { ...sample.transform.rotation },
    },
    velocity: { ...sample.velocity },
    angularVelocity: { ...sample.angularVelocity },
    acceleration: { ...sample.acceleration },
  };
}
