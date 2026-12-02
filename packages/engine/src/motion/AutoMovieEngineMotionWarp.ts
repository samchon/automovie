import type {
  IAutoMovieMotionWarp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineEnvelope } from "./AutoMovieEngineEnvelope";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";

/**
 * Retarget an authored path at its landing instant.
 *
 * Uses the displacement map of Witkin and Popović (SIGGRAPH 1995) and
 * target-frame weights as in Unity's `Animator.MatchTarget`.
 */
export namespace AutoMovieEngineMotionWarp {
  /**
   * Bind the mask and optional world pivot for a landing correction.
   *
   * Wrap the heading difference to (−180, 180] degrees before weighting it.
   * With a pivot, compute translation from the turned landing point. Full
   * translation weights align that point with the target origin.
   * A target directly above or below a face-mode landing gives zero turn.
   */
  export function prepareDisplacement(
    mask?: IAutoMovieMotionWarp.IMask,
    pivot?: IAutoMovieVector3,
  ): (
    landing: IAutoMovieRigidTransform,
    target: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionWarp.IDisplacement {
    const turn: ITurn = prepareHeadingDifference(
      mask?.turn ?? "match",
      mask?.rotation ?? 1,
    );
    const translate: ITranslation = prepareTranslation(mask?.translation);
    const turnPoint: ITurnPoint = prepareTurnPoint(
      mask?.rotation === 0 ? undefined : pivot,
    );
    return (
      landing: IAutoMovieRigidTransform,
      target: IAutoMovieRigidTransform,
    ): IAutoMovieMotionWarp.IDisplacement => {
      const yaw: number = turn(landing, target);
      const point: IAutoMovieVector3 = turnPoint(landing.position, yaw);
      return { translation: translate(point, target), yaw };
    };
  }

  /**
   * Admit a landing correction within its stretch and turn limits.
   *
   * Travel is the nonnegative authored path length over the window, in metres.
   * If both limits fail, report stretch first.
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
    const turn: number = Math.abs(warp.yaw);
    if (turn > limits.turn)
      return {
        success: false,
        type: "turn",
        asked: turn,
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
   * Prepare the minimum-jerk translation weight over local seconds.
   *
   * End follows start. The weight is 0 through start and 1 from end onward.
   */
  export function prepareShare(
    start: number,
    end: number,
  ): (t: number) => number {
    return prepareTurn(start, end, 1);
  }

  /**
   * Prepare the minimum-jerk turn weight over local seconds.
   *
   * End follows start. Rate is at least 1. A rate of 2 ends the turn halfway
   * through the translation window.
   */
  export function prepareTurn(
    start: number,
    end: number,
    rate: number,
  ): (t: number) => number {
    const duration: number = end - start;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number =>
      t <= start ? 0 : share(((t - start) / duration) * rate);
  }

  /**
   * Prepare warp weight from cumulative chord length, as in Unreal's skew warp.
   *
   * Sample at preparation on uniform local-second intervals no longer than
   * `step`. Hold the weight while travel pauses. A still path uses the
   * minimum-jerk time weight.
   *
   * Cumulative chord lengths follow Godot 7c97c297793c,
   * `scene/resources/curve.cpp`, `Curve3D::_bake`.
   *
   * @throws {Error} If end does not follow start or step is nonpositive.
   */
  export function prepareSkew(
    path: (t: number) => IAutoMovieVector3,
    start: number,
    end: number,
    step: number,
  ): (t: number) => number {
    if (end <= start) throw new Error("A skew warp needs an advancing window");
    if (step <= 0) throw new Error("A skew warp needs a positive step");
    const duration: number = end - start;
    const count: number = Math.max(1, Math.ceil(duration / step));
    const lengths: number[] = [0];
    let previous: IAutoMovieVector3 = { ...path(start) };
    for (let i: number = 1; i <= count; ++i) {
      const point: IAutoMovieVector3 = {
        ...path(i === count ? end : start + (duration * i) / count),
      };
      lengths.push(
        lengths[i - 1]! + AutoMovieEngineVector3.distance(previous, point),
      );
      previous = point;
    }
    const whole: number = lengths[count]!;
    if (whole === 0) return prepareShare(start, end);
    const weights: readonly number[] = lengths.map(
      (length: number): number => length / whole,
    );
    const segments: readonly ((ratio: number) => number)[] = weights
      .slice(0, -1)
      .map((weight: number, i: number): ((ratio: number) => number) => {
        const next: number = weights[i + 1]!;
        return weight === next
          ? (): number => weight
          : AutoMovieEngineEnvelope.prepareLerp(weight, next);
      });
    return (t: number): number => {
      if (t <= start) return 0;
      if (t >= end) return 1;
      const along: number = ((t - start) / duration) * count;
      const i: number = Math.min(count - 1, Math.floor(along));
      return segments[i]!(along - i);
    };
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
    function axis(o: number, l: number, g: number): IAxisScale {
      const travel: number = l - o;
      return Math.abs(travel) < 1e-3
        ? { factor: 1, rest: g - l }
        : { factor: (g - o) / travel, rest: 0 };
    }
    const x: IAxisScale = axis(opening.x, landing.x, goal.x);
    const y: IAxisScale = axis(opening.y, landing.y, goal.y);
    const z: IAxisScale = axis(opening.z, landing.z, goal.z);
    return {
      factors: { x: x.factor, y: y.factor, z: z.factor },
      rest: { x: x.rest, y: y.rest, z: z.rest },
    };
  }

  /**
   * Bind a world translation to apply by weight to a live world point.
   */
  export function prepareApply(
    warp: IAutoMovieMotionWarp.IDisplacement,
  ): (point: IAutoMovieVector3, weight: number) => IAutoMovieVector3 {
    const { x, y, z }: IAutoMovieVector3 = warp.translation;
    return (point: IAutoMovieVector3, weight: number): IAutoMovieVector3 => ({
      x: point.x + x * weight,
      y: point.y + y * weight,
      z: point.z + z * weight,
    });
  }

  /**
   * Bind a yaw to apply by weight about world +Y to a live rotation.
   */
  export function prepareRotate(
    warp: IAutoMovieMotionWarp.IDisplacement,
  ): (rotation: IAutoMovieQuaternion, weight: number) => IAutoMovieQuaternion {
    const yaw: number = warp.yaw;
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    return (
      rotation: IAutoMovieQuaternion,
      weight: number,
    ): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(about(yaw * weight), rotation),
      );
  }
}

/*
 * World +Y, the axis a warp turns about.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

interface IAxisScale {
  factor: number;
  rest: number;
}

interface ITurn {
  (landing: IAutoMovieRigidTransform, target: IAutoMovieRigidTransform): number;
}

function prepareHeadingDifference(
  mode: NonNullable<IAutoMovieMotionWarp.IMask["turn"]>,
  weight: number,
): ITurn {
  if (weight === 0) return (): number => 0;
  return mode === "face"
    ? (
        landing: IAutoMovieRigidTransform,
        target: IAutoMovieRigidTransform,
      ): number => {
        const from: number = heading(landing.rotation);
        const aim: number = toward(landing.position, target.position, from);
        return wrap(aim - from) * weight;
      }
    : (
        landing: IAutoMovieRigidTransform,
        target: IAutoMovieRigidTransform,
      ): number =>
        wrap(heading(target.rotation) - heading(landing.rotation)) * weight;
}

interface ITurnPoint {
  (point: IAutoMovieVector3, yaw: number): IAutoMovieVector3;
}

function prepareTurnPoint(pivot: IAutoMovieVector3 | undefined): ITurnPoint {
  if (pivot === undefined)
    return (point: IAutoMovieVector3): IAutoMovieVector3 => point;
  const center: IAutoMovieVector3 = { ...pivot };
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  return (point: IAutoMovieVector3, yaw: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      center,
      AutoMovieEngineQuaternion.rotateVector(
        about(yaw),
        AutoMovieEngineVector3.subtract(point, center),
      ),
    );
}

interface ITranslation {
  (
    point: IAutoMovieVector3,
    target: IAutoMovieRigidTransform,
  ): IAutoMovieVector3;
}

function prepareTranslation(
  weights: IAutoMovieVector3 | undefined,
): ITranslation {
  const { x, y, z }: IAutoMovieVector3 = weights ?? { x: 1, y: 1, z: 1 };
  if (x === 1 && y === 1 && z === 1)
    return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) =>
      AutoMovieEngineVector3.subtract(target.position, point);
  if (x === y && y === z)
    return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) =>
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(target.position, point),
        x,
      );
  return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) => {
    const world: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target.position,
      point,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(target.rotation),
      world,
    );
    return AutoMovieEngineQuaternion.rotateVector(target.rotation, {
      x: local.x * x,
      y: local.y * y,
      z: local.z * z,
    });
  };
}

/*
 * A rotation's heading: its +Z's direction about world +Y, degrees, 0 facing
 * +Z.
 */
function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    FORWARD,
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
