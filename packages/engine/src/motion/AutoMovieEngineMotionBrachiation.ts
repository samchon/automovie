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

    /** Requested transfer mode. The periodic model admits ricochetal flight. */
    mode: "ricochetal" | "continuous";

    /** Release angle from hanging in degrees, strictly between 0 and 90. */
    angle: number;
  }

  /** A bearing interval, starting at grasp and ending at release. */
  export interface IHold extends IAutoMovieMotionInterval {
    /** Zero-based hold index. The terminal hold has no release. */
    hold: number;
  }

  /** A plan beginning at the first grasp and ending at the last grasp. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Bearing intervals in order, with an open-ended terminal hold. */
    holds: readonly IHold[];

    /** The flights on the plan clock, from release to grasp. */
    flights: readonly IFlight[];
  }

  /** A flight's half-open interval on the plan clock. */
  export type IFlight = IAutoMovieMotionInterval;

  /** Why a travel is refused. */
  export type RefusalKind = "holds" | "arm" | "angle" | "mode" | "reach";

  /**
   * Prepare a straight, level ricochetal course with equally spaced holds.
   *
   * Each held swing runs from the incoming catch angle to the outgoing
   * release angle. The intervening parabola is tangent to both swings.
   * The first displacement sets the timing. Adjacent displacements may differ
   * by coordinate roundoff within film refinement. Each swing is placed at
   * its authored hold, and each flight needs positive horizontal separation
   * both in the course plane and after placement in world coordinates.
   * Entry and exit are cuts on the periodic point-mass orbit. Body
   * orientation is fixed because the model has no rotational body state.
   *
   * Bertram et al. 1999, J. Exp. Biol. 202:2609–2617, Fig. 1B and equations 1–5.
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
    if (mode === "continuous")
      return refuseKernel(
        "mode",
        "mode",
        0,
        "choose ricochetal or provide a continuous-contact transfer plan",
      );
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
    const minimumSpacing: number = 2 * reach;
    const reachFix: string =
      "space the holds farther than " + minimumSpacing + " m or reduce the angle";
    if (spacing <= minimumSpacing)
      return refuseKernel("reach", "holds[1]", spacing, reachFix);
    const horizontal: IAutoMovieVector3 = {
      x: stepX / spacing,
      y: 0,
      z: stepZ / spacing,
    };
    const offsetX: number = reach * horizontal.x;
    const offsetZ: number = reach * horizontal.z;
    const stepRoundoffX: number = displacementRoundoff(first.x, second.x, stepX);
    const stepRoundoffZ: number = displacementRoundoff(first.z, second.z, stepZ);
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
          if (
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
          const across: number = x * horizontal.x + z * horizontal.z;
          if (across <= minimumSpacing)
            return refuseKernel(
              "reach",
              "holds[" + index + "]",
              across,
              reachFix,
            );
        }
      }
      const placedGap: number =
        (hold.x - offsetX - (previous.x + offsetX)) * horizontal.x +
        (hold.z - offsetZ - (previous.z + offsetZ)) * horizontal.z;
      if (placedGap <= 0)
        return refuseKernel(
          "holds",
          "holds[" + index + "]",
          placedGap,
          "place the course nearer the world origin or increase the flight span",
        );
      previous = hold;
    }

    const g: number = AutoMovieEngineGravity.STANDARD;
    const verticalDrop: number = arm * cosine;
    // Equal-height endpoints are separated by D - 2 L sin(angle). Newtonian
    // flight over that distance fixes the tangent speed (Bertram Fig. 1B).
    const flightSpeed: number = Math.sqrt(
      (g * (spacing - minimumSpacing)) / (2 * sine * cosine),
    );
    const across: number = flightSpeed * cosine;
    const up: number = flightSpeed * sine;
    const flightDuration: number = (2 * up) / g;
    const swing: ISwing = prepareSwing(arm, radians, flightSpeed / arm);
    const flight: AutoMovieEngineMotionBallistic.IPrepared =
      AutoMovieEngineMotionBallistic.prepare({
        origin: { x: reach, y: -verticalDrop, z: 0 },
        velocity: { x: across, y: up, z: 0 },
        gravity: AutoMovieEngineGravity.DOWN,
        radius: 0,
        end: flightDuration,
      });
    const air: (t: number) => ICourseSample = (t: number): ICourseSample => {
      const state: AutoMovieEngineMotionBallistic.IState = flight.at(t);
      return {
        x: state.position.x,
        y: state.position.y,
        vx: state.velocity.x,
        vy: state.velocity.y,
        ax: 0,
        ay: -g,
      };
    };
    const place: ReturnType<typeof prepareCourseFrame> =
      prepareCourseFrame(horizontal);
    const segments: ISegment[] = [];
    const spans: IHold[] = [];
    const flights: IFlight[] = [];
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    let start: number = 0;
    for (let index: number = 0; index < holds.length - 1; ++index) {
      const release: number = start + swing.end;
      const next: number = release + flightDuration;
      const frame: ReturnType<typeof place> = place(holds[index]!);
      segments.push(
        prepareSegment(start, frame, swing.at),
        prepareSegment(release, frame, air),
      );
      spans.push({ hold: index, start, end: release });
      flights.push({ start: release, end: next });
      instants.push(
        { time: start, label: "grasp" + (index + 1) },
        { time: release, label: "release" + (index + 1) },
      );
      start = next;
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

/** A bearing phase on its own clock. */
interface ISwing {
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
 * Prepare the symmetric pendulum arc by energy and invert its endpoint phase.
 * NIST DLMF 22.19.2, 22.19.3 and 22.17 give libration and reciprocal modulus.
 */
function prepareSwing(
  arm: number,
  angle: number,
  incomingRate: number,
): ISwing {
  const omegaSquared: number = AutoMovieEngineGravity.STANDARD / arm;
  const omega: number = Math.sqrt(omegaSquared);
  const halfSine: number = Math.sin(angle / 2);
  const energy: number = halfSine ** 2 + (incomingRate / (2 * omega)) ** 2;
  const k: number = Math.sqrt(Math.min(1, energy));
  const parameter: number = Math.min(energy, 1 / energy);
  const phaseRate: number = omega * Math.sqrt(Math.max(1, energy));
  const jacobi: (u: number) => AutoMovieEngineEllipticFunctions.IJacobi =
    AutoMovieEngineEllipticFunctions.prepareJacobi(parameter);
  const target: number = Math.min(1, halfSine / k);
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
  const halfPhase: number = (bracket.low + bracket.high) / 2;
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
