import type {
  IAutoMovieMotionWarp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";

/**
 * Motion warping for any entity: an authored path brought onto a target by a
 * displacement map over a window, so the path keeps its own shape and lands
 * where the target is (Witkin and Popović, "Motion Warping", SIGGRAPH 1995;
 * Unreal's Motion Warping; Unity's `Animator.MatchTarget`).
 *
 * A warp is read in three steps, each a pure function of its arguments: the
 * whole displacement from where the path lands to the target, masked per axis
 * (`displacement`); the share of it reached at a second (`share`, `turn`,
 * `skew`) or the scale of the path's travel (`scale`); and the warped point or
 * heading (`apply`, `rotate`). The minimum-jerk share
 * (Flash and Hogan 1985) starts and ends with zero velocity and acceleration,
 * so a warp adds no step to the path's speed or acceleration at either end of
 * its window.
 */
export namespace AutoMovieEngineMotionWarp {
  /**
   * Prepare the whole displacement that brings a landing frame onto a target
   * frame.
   *
   * The turn about world +Y is the target's heading less the landing's
   * (`match`), or the heading from the landing point toward the target's
   * origin less the landing's (`face`), wrapped into (-180, 180] and weighed
   * by the mask's rotation. When a pivot is given (an entity's root, turned by
   * the warp while a point on it is to land), the landing point is first
   * turned about the pivot by that turn, so the point lands on the target
   * exactly. The translation from the (turned) landing point to the target's
   * origin is weighed per axis of the target frame.
   *
   * @param mask The axes warped; every axis when absent.
   * @param pivot The point the turn is taken about, world; the landing point
   *   when absent.
   * @returns A reader of the translation, world metres, and the turn, degrees,
   *   by where the authored path is at its landing instant and the target
   *   frame, both world.
   */
  export function prepareDisplacement(
    mask?: IAutoMovieMotionWarp.IMask,
    pivot?: IAutoMovieVector3,
  ): (
    landing: IAutoMovieRigidTransform,
    target: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionWarp.IDisplacement {
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const weight: number = mask?.rotation ?? 1;
    const weights: IAutoMovieVector3 = mask?.translation ?? {
      x: 1,
      y: 1,
      z: 1,
    };
    return (
      landing: IAutoMovieRigidTransform,
      target: IAutoMovieRigidTransform,
    ): IAutoMovieMotionWarp.IDisplacement => {
      const from: number = heading(landing.rotation);
      const aim: number =
        mask?.turn === "face"
          ? toward(landing.position, target.position, from)
          : heading(target.rotation);
      const yaw: number = wrap(aim - from) * weight;
      const turned: IAutoMovieVector3 =
        pivot === undefined
          ? landing.position
          : AutoMovieEngineVector3.add(
              pivot,
              AutoMovieEngineQuaternion.rotateVector(
                about(yaw),
                AutoMovieEngineVector3.subtract(landing.position, pivot),
              ),
            );
      const world: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target.position,
        turned,
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(target.rotation),
        world,
      );
      return {
        translation: AutoMovieEngineQuaternion.rotateVector(target.rotation, {
          x: local.x * weights.x,
          y: local.y * weights.y,
          z: local.z * weights.z,
        }),
        yaw,
      };
    };
  }

  /**
   * Whether a warp stays within how far it may bend an authored path: its
   * translation at most `stretch` times the path's own travel over the window,
   * and its turn at most `turn` degrees. A warp beyond either bound no longer
   * reads as the authored motion; refuse it with the limit rather than
   * clamping it, since a clamped warp misses its target (the laws' "Out of
   * reach"). Unreal's Lyra keeps stride and play-rate warps within 15 to 20%
   * (Epic Games, "Adapting Lyra animation to your UE5 game").
   *
   * @param warp The displacement (`displacement`).
   * @param travel The authored path's travel over the warp's window, metres,
   *   not negative.
   * @param limits The largest share of that travel the translation may add,
   *   such as 0.2, and the largest turn, degrees.
   * @returns Success, or the axis refused with its asked amount and its
   *   limit: fix by choosing a landing nearer the target or another row.
   */
  export function admit(
    warp: IAutoMovieMotionWarp.IDisplacement,
    travel: number,
    limits: IAdmitLimits,
  ): IAdmitted | IRefused {
    const asked: number = AutoMovieEngineVector3.length(warp.translation);
    const reach: number = limits.stretch * travel;
    if (asked > reach)
      return { success: false, type: "stretch", asked, limit: reach };
    if (Math.abs(warp.yaw) > limits.turn)
      return {
        success: false,
        type: "turn",
        asked: Math.abs(warp.yaw),
        limit: limits.turn,
      };
    return { success: true };
  }

  /** How far a warp may bend an authored path. */
  export interface IAdmitLimits {
    /** The largest translation, as a share of the path's travel, from 0. */
    stretch: number;

    /** The largest turn, degrees, from 0. */
    turn: number;
  }

  /** A warp within its limits. */
  export interface IAdmitted {
    /** Discriminant. */
    success: true;
  }

  /** A warp beyond a limit. */
  export interface IRefused {
    /** Discriminant. */
    success: false;

    /** Which limit: the translation (`stretch`, metres) or the turn (degrees). */
    type: "stretch" | "turn";

    /** The amount the warp asks. */
    asked: number;

    /** The most the limit allows. */
    limit: number;
  }

  /**
   * Prepare the weight of a warp at a second of its window by time: the
   * minimum-jerk curve of `(t - start) / (end - start)`, 0 before the window, 1
   * from its landing instant on.
   *
   * @param start Seconds the window opens.
   * @param end Seconds the path lands; after `start`.
   * @returns A reader of the weight at `t` seconds, in [0, 1].
   */
  export function prepareShare(
    start: number,
    end: number,
  ): (t: number) => number {
    const span: number = end - start;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => share((t - start) / span);
  }

  /**
   * Prepare the weight of a warp's turn at a second: the minimum-jerk curve of
   * the window's time multiplied by `rate`, so a rate of 2 completes the turn
   * halfway through the window.
   *
   * @param start Seconds the window opens.
   * @param end Seconds the path lands; after `start`.
   * @param rate How much faster than the translation the turn completes, at
   *   least 1.
   * @returns A reader of the weight at `t` seconds, in [0, 1].
   */
  export function prepareTurn(
    start: number,
    end: number,
    rate: number,
  ): (t: number) => number {
    const span: number = end - start;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number =>
      share(Math.min(1, ((t - start) / span) * rate));
  }

  /**
   * Prepare the weight of a warp by path, once over its window: the
   * authored path's length travelled since the window opened over its whole
   * length to the landing instant, so a path that pauses gains no
   * displacement while still (Unreal's skew warp). The length is the polyline
   * through samples `step` seconds apart, the path having no closed-form
   * length in general, read between samples along the chord; a path that
   * does not move takes the weight by time.
   *
   * @param path The authored path's point at a second; read only here.
   * @param start Seconds the window opens.
   * @param end Seconds the path lands; after `start`.
   * @param step The sampling interval, seconds; positive.
   * @returns A reader of the weight at `t` seconds, in [0, 1]: 0 before the
   *   window, 1 from its landing instant on.
   */
  export function prepareSkew(
    path: (t: number) => IAutoMovieVector3,
    start: number,
    end: number,
    step: number,
  ): (t: number) => number {
    const span: number = end - start;
    const count: number = Math.max(1, Math.ceil(span / step));
    const lengths: number[] = [0];
    let previous: IAutoMovieVector3 = { ...path(start) };
    for (let i: number = 1; i <= count; ++i) {
      const point: IAutoMovieVector3 = {
        ...path(i === count ? end : start + (span * i) / count),
      };
      lengths.push(
        lengths[i - 1]! + AutoMovieEngineVector3.distance(previous, point),
      );
      previous = point;
    }
    const whole: number = lengths[count]!;
    const between: (t: number) => number =
      whole === 0
        ? prepareShare(start, end)
        : (t: number): number => {
            const along: number = ((t - start) / span) * count;
            const i: number = Math.min(count - 1, Math.floor(along));
            return (
              (lengths[i]! + (lengths[i + 1]! - lengths[i]!) * (along - i)) /
              whole
            );
          };
    return (t: number): number =>
      t <= start ? 0 : t >= end ? 1 : between(t);
  }

  /**
   * The per-axis scale that maps a path's travel from its opening point to its
   * landing point onto the travel to a goal, in world axes. An axis along
   * which the path travels less than a millimetre cannot be scaled; it keeps a
   * factor of 1 and is reported as left to a displacement (`rest`).
   *
   * @param opening The path's point as the window opens, world.
   * @param landing The path's point at its landing instant, world.
   * @param goal Where the path must land instead, world: the landing point
   *   moved by a displacement's translation.
   * @returns The factors and the residual displacement, world metres.
   */
  export function scale(
    opening: IAutoMovieVector3,
    landing: IAutoMovieVector3,
    goal: IAutoMovieVector3,
  ): IAutoMovieMotionWarp.IScale {
    function axis(
      o: number,
      l: number,
      g: number,
    ): { factor: number; rest: number } {
      return Math.abs(l - o) < 1e-3
        ? { factor: 1, rest: g - l }
        : { factor: (g - o) / (l - o), rest: 0 };
    }
    const x = axis(opening.x, landing.x, goal.x);
    const y = axis(opening.y, landing.y, goal.y);
    const z = axis(opening.z, landing.z, goal.z);
    return {
      factors: { x: x.factor, y: y.factor, z: z.factor },
      rest: { x: x.rest, y: y.rest, z: z.rest },
    };
  }

  /**
   * Prepare a point's move by a weight of a displacement's translation.
   *
   * @param warp The displacement.
   * @returns A reader of the warped point, world, by the authored point, world,
   *   and the weight reached.
   */
  export function prepareApply(
    warp: IAutoMovieMotionWarp.IDisplacement,
  ): (point: IAutoMovieVector3, weight: number) => IAutoMovieVector3 {
    return (point: IAutoMovieVector3, weight: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineVector3.scale(warp.translation, weight),
      );
  }

  /**
   * Prepare a heading's turn by a weight of a displacement's turn, about world
   * +Y.
   *
   * @param warp The displacement.
   * @returns A reader of the warped rotation, world, by the authored rotation,
   *   world, and the turn's weight reached.
   */
  export function prepareRotate(
    warp: IAutoMovieMotionWarp.IDisplacement,
  ): (rotation: IAutoMovieQuaternion, weight: number) => IAutoMovieQuaternion {
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    return (
      rotation: IAutoMovieQuaternion,
      weight: number,
    ): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(about(warp.yaw * weight), rotation),
      );
  }
}

/*
 * World +Y, the axis a warp turns about.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A rotation's heading: its +Z's direction about world +Y, degrees, 0 facing
 * +Z.
 */
function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}

/*
 * The heading from one point toward another, degrees; the fallback heading
 * when they share a vertical.
 */
function toward(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  fallback: number,
): number {
  const x: number = to.x - from.x;
  const z: number = to.z - from.z;
  return x === 0 && z === 0 ? fallback : (Math.atan2(x, z) * 180) / Math.PI;
}

/*
 * An angle wrapped into (-180, 180] degrees.
 */
function wrap(degrees: number): number {
  const turned: number = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return turned === -180 ? 180 : turned;
}
