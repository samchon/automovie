import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { inverseRotationVectorJacobian } from "../../../internal/rotation/inverseRotationVectorJacobian";
import { AutoMovieEngineMotionSampling } from "../../AutoMovieEngineMotionSampling";
import type { MotionTrajectoryRead } from "./MotionTrajectoryRead";
import { MotionTrajectoryRotation } from "./MotionTrajectoryRotation";
import type { prepareMotionTrajectoryInterval } from "./prepareMotionTrajectoryInterval";

/**
 * Prepare orientation projections for trajectory playback.
 *
 * Readers may return retained quaternions. The public boundary copies them.
 */
export namespace MotionTrajectoryQuaternion {
  /** Stage a fixed turn's Hermite coefficients from its endpoint body rates. */
  export function prepareFixed(
    step: IFixedTurn,
  ): (t: number) => IAutoMovieQuaternion | null {
    const { start, end, from, to, first, last }: IFixedTurn = step;
    const duration: number = end - start;
    const vector: IAutoMovieVector3 =
      AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(from),
          to,
        ),
      );
    const slope: IAutoMovieVector3 | null = inverseRotationVectorJacobian(
      vector,
      last,
    );
    // The normalized Hermite tangents are in radians. Very large rates need
    // the basis weights applied to the duration before multiplying the rates.
    const scaled: boolean =
      slope !== null &&
      (duration <= 1 ||
        Math.max(
          Math.abs(first.x),
          Math.abs(first.y),
          Math.abs(first.z),
          Math.abs(slope.x),
          Math.abs(slope.y),
          Math.abs(slope.z),
        ) < Number.MAX_VALUE / duration);
    const outgoing: IAutoMovieVector3 = scaled
      ? MotionTrajectoryRotation.scaled(first, duration)!
      : first;
    const incoming: IAutoMovieVector3 | null =
      slope === null || !scaled
        ? slope
        : MotionTrajectoryRotation.scaled(slope, duration)!;
    return (t: number): IAutoMovieQuaternion | null => {
      if (t >= end) return to;
      if (t <= start) return from;
      const u: number = (t - start) / duration;
      if (u >= 1) return to;
      if (incoming === null)
        throw new Error(
          "The fixed orientation's endpoint differential is not representable",
        );
      const v: number = 1 - u;
      const u2: number = u * u;
      // Same factored Hermite basis as the fixed vector reader, with h00
      // absent because the starting rotation vector is zero.
      const h01: number = u2 * (3 - 2 * u);
      let h10: number = u * (v * v);
      let h11: number = -u2 * v;
      if (!scaled) {
        h10 *= duration;
        h11 *= duration;
      }
      return MotionTrajectoryRotation.turn(from, {
        x: h10 * outgoing.x + h01 * vector.x + h11 * incoming.x,
        y: h10 * outgoing.y + h01 * vector.y + h11 * incoming.y,
        z: h10 * outgoing.z + h01 * vector.z + h11 * incoming.z,
      });
    };
  }

  /** Project accepted dense rotation coefficients at a located time. */
  export function prepareDense(
    steps: readonly MotionTrajectoryRead.IDenseStep[],
    end: IAutoMovieQuaternion | null,
  ): (
    located: prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult | undefined,
  ) => IAutoMovieQuaternion | null {
    const turns: readonly ((u: number) => IAutoMovieQuaternion | null)[] =
      steps.map(
        (
          step: MotionTrajectoryRead.IDenseStep,
        ): ((u: number) => IAutoMovieQuaternion | null) => {
          const q: IAutoMovieQuaternion | null = step.q;
          if (q === null) return (): null => null;
          const curve: (u: number) => IAutoMovieVector3 =
            MotionTrajectoryRotation.prepareCurve(step.turns);
          return (u: number): IAutoMovieQuaternion | null =>
            MotionTrajectoryRotation.turn(q, curve(u));
        },
      );
    return (
      located: prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult | undefined,
    ): IAutoMovieQuaternion | null =>
      located === undefined ? end : turns[located.index]!(located.u);
  }

  /** One fixed interval's orientation and body rate at each end. */
  interface IFixedTurn {
    start: number;
    end: number;
    from: IAutoMovieQuaternion;
    to: IAutoMovieQuaternion;
    first: IAutoMovieVector3;
    last: IAutoMovieVector3;
  }
}
