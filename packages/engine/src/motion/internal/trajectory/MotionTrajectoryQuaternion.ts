import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { inverseRotationVectorJacobian } from "../../../math/internal/inverseRotationVectorJacobian";
import { AutoMovieEngineMotionSampling } from "../../AutoMovieEngineMotionSampling";
import type { IMotionTrajectoryIntervalResult } from "./MotionTrajectoryInterval";
import type { MotionTrajectoryRead } from "./MotionTrajectoryRead";
import { MotionTrajectoryRotation } from "./MotionTrajectoryRotation";

/*
 * Numeric quaternion projections shared by full and orientation-only reads.
 * Returned internal readers may borrow their numeric records; the public
 * trajectory boundary copies every quaternion before returning it.
 */
export namespace MotionTrajectoryQuaternion {
  /*
   * Project fixed knots through a cubic with exact endpoint body derivatives.
   */
  export function prepareFixed(
    props: MotionTrajectoryRead.IFixed,
  ): (t: number) => IAutoMovieQuaternion | null {
    const { t0, t1, h, times, qs, ks, oriented }: MotionTrajectoryRead.IFixed =
      props;
    if (!oriented) return (): null => null;
    const turns: readonly ITurn[] = times
      .slice(0, -1)
      .map((start: number, i: number): ITurn => {
        const vector: IAutoMovieVector3 =
          AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(qs[i]!),
              qs[i + 1]!,
            ),
          );
        return {
          start,
          span: times[i + 1]! - start,
          from: qs[i]!,
          to: qs[i + 1]!,
          rate: ks[i]!.w!,
          vector,
          slope: inverseRotationVectorJacobian(vector, ks[i + 1]!.w!),
        };
      });
    return (t: number): IAutoMovieQuaternion | null => {
      const held: number = Math.max(t0, Math.min(t1, t));
      const { start, span, from, to, rate, vector, slope }: ITurn =
        turns[Math.min(turns.length - 1, Math.floor((held - t0) / h))]!;
      const u: number = (held - start) / span;
      if (u >= 1) return to;
      if (slope === null)
        throw new Error(
          "The fixed orientation's endpoint differential is not representable",
        );
      const u2: number = u * u;
      const u3: number = u2 * u;
      const h10: number = u3 - 2 * u2 + u;
      const h01: number = -2 * u3 + 3 * u2;
      const h11: number = u3 - u2;
      const slope0: number = h10 * span;
      const slope1: number = h11 * span;
      return MotionTrajectoryRotation.turn(from, {
        x: slope0 * rate.x + h01 * vector.x + slope1 * slope.x,
        y: slope0 * rate.y + h01 * vector.y + slope1 * slope.y,
        z: slope0 * rate.z + h01 * vector.z + slope1 * slope.z,
      });
    };
  }

  /*
   * Project accepted dense rotation coefficients without the vector block.
   */
  export function prepareDense(
    locate: (t: number) => IMotionTrajectoryIntervalResult | undefined,
    steps: readonly MotionTrajectoryRead.IDenseStep[],
    end: IAutoMovieQuaternion | null,
  ): (t: number) => IAutoMovieQuaternion | null {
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
    return (t: number): IAutoMovieQuaternion | null => {
      const located: IMotionTrajectoryIntervalResult | undefined = locate(t);
      return located === undefined ? end : turns[located.index]!(located.u);
    };
  }

  /*
   * One fixed interval's turn.
   */
  interface ITurn {
    /*
     * Its first second.
     */
    start: number;

    /*
     * Its length, seconds.
     */
    span: number;

    /*
     * The orientation at its start.
     */
    from: IAutoMovieQuaternion;

    /*
     * The orientation at its end.
     */
    to: IAutoMovieQuaternion;

    /*
     * The body rate at its start.
     */
    rate: IAutoMovieVector3;

    /*
     * The rotation vector from its start to its end.
     */
    vector: IAutoMovieVector3;

    /*
     * The vector's rate at its end, null where it is not representable.
     */
    slope: IAutoMovieVector3 | null;
  }
}
