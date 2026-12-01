import type {
  AutoMovieHumanLimb,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedFits,
} from "@automovie/interface";

import type { IPreparedLimbJoints } from "../../perform/internal/IPreparedLimbJoints";
import { closePreparedFit } from "../../perform/internal/closePreparedFit";
import type { IHumanFitSample } from "./IHumanFitSample";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanFitKnots } from "./prepareHumanFitKnots";
import { radiansHumanCurve } from "./radiansHumanCurve";

/*
 * A limb's solutions over one stretch as curves about its goal's frame, through
 * the solutions the closed form would otherwise miss.
 */
export function prepareHumanFitLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  samples: readonly IHumanFitSample[],
): IAutoMovieMotionHumanPreparedFits.ILimb {
  function through(
    knots: readonly number[],
  ): IAutoMovieMotionHumanPreparedFits.ILimb {
    const at: readonly IHumanFitSample[] = knots.map(
      (knot: number): IHumanFitSample => samples[knot]!,
    );
    return {
      limb,
      from: samples[0]!.seconds,
      to: samples[samples.length - 1]!.seconds,
      branch: samples[0]!.branch,
      position: prepareHumanCurve({
        type: "vector",
        keys: at.map(({ seconds, end }: IHumanFitSample) => ({
          type: "pass",
          time: seconds,
          value: end.position,
        })),
      }),
      rotation: prepareHumanCurve({
        type: "rotation",
        keys: at.map(({ seconds, end }: IHumanFitSample) => ({
          type: "pass",
          time: seconds,
          value: end.rotation,
        })),
      }),
      swivel: radiansHumanCurve(
        prepareHumanCurve({
          type: "scalar",
          angle: true,
          keys: at.map(({ seconds, swivel }: IHumanFitSample) => ({
            type: "pass",
            time: seconds,
            value: swivel,
          })),
        }),
      ),
      twist: radiansHumanCurve(
        prepareHumanCurve({
          type: "scalar",
          keys: at.map(({ seconds, twist }: IHumanFitSample) => ({
            type: "pass",
            time: seconds,
            value: twist,
          })),
        }),
      ),
    };
  }
  return through(
    prepareHumanFitKnots(
      samples.length,
      (knots: readonly number[]): readonly number[] => {
        const fit: IAutoMovieMotionHumanPreparedFits.ILimb = through(knots);
        return samples.map((sample: IHumanFitSample): number =>
          missed(
            closePreparedFit(
              body,
              fit,
              sample.parent,
              sample.goal,
              sample.seconds,
            ),
            sample,
          ),
        );
      },
    ),
  );
}

/*
 * The farthest any of the limb's joints lies from its solution, degrees.
 */
function missed(closed: IPreparedLimbJoints, sample: IHumanFitSample): number {
  return Math.max(
    ...[closed.upper, closed.lower, ...(sample.turned ? [closed.end] : [])].map(
      (joint: IAutoMovieJointPose, i: number): number =>
        Math.max(
          apart(joint.flexion ?? 0, sample.joints[i]![0]),
          apart(joint.abduction ?? 0, sample.joints[i]![1]),
          apart(joint.twist ?? 0, sample.joints[i]![2]),
        ),
    ),
  );
}

/*
 * The smaller turn between two angles, degrees.
 */
function apart(a: number, b: number): number {
  return Math.abs(((((a - b) % 360) + 540) % 360) - 180);
}
