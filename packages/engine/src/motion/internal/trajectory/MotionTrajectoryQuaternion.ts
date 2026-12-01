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
  export function fixed(
    props: MotionTrajectoryRead.IFixed,
  ): (time: number) => IAutoMovieQuaternion | null {
    const { t0, t1, h, times, qs, ks, oriented }: MotionTrajectoryRead.IFixed =
      props;
    return (time: number): IAutoMovieQuaternion | null => {
      if (!oriented) return null;
      const t: number = Math.max(t0, Math.min(t1, time));
      const i: number = Math.min(times.length - 2, Math.floor((t - t0) / h));
      const span: number = times[i + 1]! - times[i]!;
      const u: number = (t - times[i]!) / span;
      if (u >= 1) return qs[i + 1]!;
      const vector: IAutoMovieVector3 =
          AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(qs[i]!),
              qs[i + 1]!,
            ),
          );
        const slope: IAutoMovieVector3 | null = inverseRotationVectorJacobian(
          vector,
          ks[i + 1]!.w!,
        );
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
      const w0: IAutoMovieVector3 = ks[i]!.w!;
      return MotionTrajectoryRotation.turn(qs[i]!, {
        x: slope0 * w0.x + h01 * vector.x + slope1 * slope.x,
        y: slope0 * w0.y + h01 * vector.y + slope1 * slope.y,
        z: slope0 * w0.z + h01 * vector.z + slope1 * slope.z,
      });
    };
  }

  /*
   * Project accepted dense rotation coefficients without the vector block.
   */
  export function dense(
    locate: (time: number) => IMotionTrajectoryIntervalResult | undefined,
    end: IAutoMovieQuaternion | null,
  ): (time: number) => IAutoMovieQuaternion | null {
    return (time: number): IAutoMovieQuaternion | null => {
      const located: IMotionTrajectoryIntervalResult | undefined = locate(time);
      if (located === undefined) return end;
      const { step, u }: IMotionTrajectoryIntervalResult | undefined = located;
      return step.q === null
        ? null
        : MotionTrajectoryRotation.turn(
            step.q,
            MotionTrajectoryRotation.curve(step.turns, u),
          );
    };
  }

}
