import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanAdaptiveKnots } from "../../posture/internal/prepareHumanAdaptiveKnots";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { IPrepareHumanAdaptiveKnotsKnots } from "../../posture/internal/IPrepareHumanAdaptiveKnotsKnots";

/*
 * Interpolate observed elbow hints while the hand keeps its exact goal.
 * Parameter duration: The path's length, seconds.
 * Parameter events: The seconds a knot is required at.
 * Parameter arm: The body, the arm and the fallback.
 * Parameter request: The posture, the wrist and the hand's rotation at a
 * second.
 * Returns: The elbow hint at a second.
 */
export function prepareHumanElbowPath(
  duration: number,
  events: readonly number[],
  arm: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">,
  request: (
    t: number,
  ) => Omit<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">,
): (t: number) => IAutoMovieVector3 {
  const solve: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve> =
    AutoMovieMotionHumanBend.prepareSolve(arm);
  const { trajectory }: IPrepareHumanAdaptiveKnotsKnots =
    prepareHumanAdaptiveKnots({
      from: 0,
      to: duration,
      requiredTimes: events,
      tolerance: { kind: "absolute", absolute: 0.002 },
      maxKnots: 64,
      evaluate: (t: number): readonly number[] => {
        const elbow: IAutoMovieVector3 = solve(request(t));
        return [elbow.x, elbow.y, elbow.z];
      },
    });
  return (t: number): IAutoMovieVector3 => {
    const [x, y, z]: number[] = trajectory.position(t);
    return { x: x!, y: y!, z: z! };
  };
}
