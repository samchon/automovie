import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "../math";
import { AutoMovieEngineMotionBallistic } from "./AutoMovieEngineMotionBallistic";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Swimming by pulsed jets, as a jellyfish's bell or a squid's mantle does.
 *
 * Use it for the body's advance and the bell's closing. For a body that
 * undulates use `AutoMovieEngineMotionChain.wave`, and for a hull
 * `AutoMovieEngineMotionHydrodynamics`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionJet {
  /** A jetting body. */
  export interface IProps {
    /** The bell's radius at rest, metres, positive. */
    radius: number;

    /** The bell's depth, metres, positive. */
    depth: number;

    /** Seconds a pulse takes, positive. */
    period: number;

    /** The share of a pulse spent contracting, above 0 and under 1. */
    contraction: number;

    /** The share of a pulse spent refilling, above 0. */
    refill: number;

    /** The share of the bell's radius closed at full contraction, 0 to 1. */
    closing: number;

    /** The jet opening's radius at rest, metres, positive. */
    opening: number;

    /** The body's drag factor, per metre, positive. */
    drag: number;

    /** The body's mass with the water it carries, kilograms, positive. */
    mass: number;

    /** The film second the first contraction begins. */
    start: number;

    /** Pulses in the run, at least 1. */
    count: number;

    /** Where it starts, world metres. */
    origin: IAutoMovieVector3;

    /** The direction it swims, any nonzero length. */
    direction: IAutoMovieVector3;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A planned swim. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Metres advanced by a settled pulse. */
    stride: number;

    /** The bell's closing at a film second, 0 open to 1 fully contracted. */
    closing: (t: number) => number;

    /** The cycle's count at a film second, turns. */
    turns: (t: number) => number;
  }

  /** Why a swim is refused. */
  export type RefusalKind = "size" | "shares" | "drag";

  /**
   * Plans a run of pulses, each a contraction, a refill and a coast.
   *
   * It claims the body's frame, +Z ahead, and instants `contract<k>`,
   * `refill<k>` and `coast<k>`. The coast is the drag coast of
   * `AutoMovieEngineMotionBallistic.prepareDragCoast`.
   *
   * Begins at the periodic inlet speed. A half-ellipsoid of fixed depth
   * ejects water at constant volume flow through a fixed opening. The jet's
   * momentum flux gives thrust during contraction. Refill draws water
   * laterally, so quadratic drag acts alone until the next contraction.
   * Closing reports normalized radial excursion. A zero stroke stays open.
   *
   * Reduced momentum balance after Xu and Dabiri (2020), equations 2-6,
   * https://doi.org/10.1126/sciadv.aaz3194. Alben, Miller and Peng (2013),
   * JFM 733, section 3 motivates the power stroke. Their wake is unresolved.
   *
   * @param props The bell, pulse timing and world placement.
   * @returns A settled swim, or the offending size, share or drag input.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { start, count, period, drag, closing, density = 1000 } = props;
    function refuse(type: RefusalKind, axis: string, value: number, fix: string): IAutoMovieEngineRefusal<RefusalKind> {
      return { success: false, type, axis, value, feasible: null, fix };
    }
    for (const axis of ["radius", "depth", "opening", "period", "mass"] as const)
      if (props[axis] <= 0)
        return refuse("size", axis, props[axis], "Supply a positive value.");
    if (drag <= 0) return refuse("drag", "drag", drag, "Supply positive drag per metre.");
    if (density <= 0) return refuse("size", "density", density, "Supply positive water density.");
    if (!Number.isSafeInteger(count) || count < 1)
      return refuse("size", "count", count, "Use a positive whole number of pulses.");
    if (closing < 0 || closing > 1)
      return refuse("shares", "closing", closing, "Use a radial closing share from zero to one.");
    if (props.contraction <= 0 || props.contraction >= 1)
      return refuse("shares", "contraction", props.contraction, "Leave time for contraction and refill.");
    if (props.refill <= 0 || props.refill + props.contraction > 1)
      return refuse("shares", "refill", props.refill, "Fit a positive refill into the remaining period.");
    if (AutoMovieEngineVector3.length(props.direction) === 0)
      return refuse("size", "direction", 0, "Give the swim a nonzero direction.");

    const origin: IAutoMovieVector3 = { ...props.origin };
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(props.direction);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween({ x: 0, y: 0, z: 1 }, direction);
    const power: number = period * props.contraction;
    const refill: number = period * props.refill;
    const glide: number = period - power;
    const areaLoss: number = closing * (2 - closing);
    const flow: number = (2 * Math.PI / 3) * props.radius ** 2 * props.depth * areaLoss / power;
    const thrust: number = density * flow ** 2 / (Math.PI * props.opening ** 2 * props.mass);
    const terminal: number = Math.sqrt(thrust / drag);
    const rate: number = terminal * drag;
    const tangent: number = Math.tanh(rate * power);
    const resistance: number = rate * glide;
    // Fixed point of powered acceleration followed by the quadratic glide.
    const linear: number = resistance * tangent;
    const inlet: number = tangent === 0 ? 0 : 2 * tangent /
      (linear + Math.hypot(linear, 2 * Math.sqrt(tangent * (tangent + resistance))));
    function powerSpeed(rise: number): number {
      return terminal * (inlet + rise) / (1 + inlet * rise);
    }
    function powerDistance(seconds: number, rise: number): number {
      const x: number = rate * seconds;
      const logCosh: number = x < 20 ? Math.log1p(Math.sinh(x) ** 2) / 2 :
        x + Math.log1p(Math.exp(-2 * x)) - Math.LN2;
      return (logCosh + Math.log1p(inlet * rise)) / drag;
    }
    const stroke: number = powerDistance(power, tangent);
    const coast = AutoMovieEngineMotionBallistic.prepareDragCoast(powerSpeed(tangent), drag);
    const stride: number = stroke + coast(glide).distance;
    const end: number = start + count * period;
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    for (let k = 0; k < count; ++k) {
      const begin: number = start + k * period;
      instants.push({ time: begin, label: "contract" + k },
        { time: begin + power, label: "refill" + k },
        { time: begin + power + refill, label: "coast" + k });
    }
    function turns(t: number): number {
      return t >= end ? count : Math.max(0, (t - start) / period);
    }
    function excursion(t: number): number {
      if (closing === 0) return 0;
      const cycles: number = turns(t);
      const phase: number = (cycles - Math.floor(cycles)) * period;
      const fraction: number = phase < power ? phase / power : Math.max(0, 1 - (phase - power) / refill);
      return fraction * (2 - closing) / (1 + Math.sqrt(Math.max(0, 1 - areaLoss * fraction)));
    }
    function at(t: number): IAutoMovieMotionFrameSample {
      const cycles: number = turns(t);
      const whole: number = Math.floor(cycles);
      let distance: number = whole * stride;
      let speed: number = 0;
      let acceleration: number = 0;
      if (t >= start && t < end) {
        const phase: number = (cycles - whole) * period;
        if (phase < power) {
          const rise: number = Math.tanh(rate * phase);
          speed = powerSpeed(rise);
          distance += powerDistance(phase, rise);
          acceleration = thrust - drag * speed ** 2;
        } else {
          const sample: AutoMovieEngineMotionBallistic.ICoast = coast(phase - power);
          speed = sample.speed;
          distance += stroke + sample.distance;
          acceleration = -drag * speed ** 2;
        }
      }
      return {
        transform: { position: AutoMovieEngineVector3.addScaled(origin, direction, distance), rotation: { ...rotation } },
        velocity: AutoMovieEngineVector3.scale(direction, speed),
        acceleration: AutoMovieEngineVector3.scale(direction, acceleration),
        angularVelocity: { x: 0, y: 0, z: 0 },
      };
    }
    return { success: true, value: { start, end, stride, instants, turns, closing: excursion, at } };
  }
}
