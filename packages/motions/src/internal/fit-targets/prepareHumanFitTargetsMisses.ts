import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";
import { prepareHumanFitTargetsError } from "./prepareHumanFitTargetsError";
import { prepareHumanFitTargetsFrame } from "./prepareHumanFitTargetsFrame";
import { prepareHumanFitTargetsTilt } from "./prepareHumanFitTargetsTilt";
import { prepareHumanFitTargetsTurn } from "./prepareHumanFitTargetsTurn";

/*
 * Signed exact-point errors or excess outside the point bound, then turns.
 * Parameter target: The goal and physical radius, if any.
 * Parameter k: Its target index.
 * Returns: The reader of the metres and radians in row order from the current
 * body reading.
 */
export function prepareHumanFitTargetsMisses(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  k: number,
): (r: IHumanFitTargetsReading) => number[] {
  const frame = prepareHumanFitTargetsFrame(target, k);
  const error = prepareHumanFitTargetsError(target);
  const bound: number | undefined = target.bound;
  const axes: readonly MissesOutAxis[] = target.axes ?? ["x", "y", "z"];
  const turn =
    target.rotation === undefined
      ? undefined
      : prepareHumanFitTargetsTurn(target.rotation);
  const normal =
    target.normal === undefined
      ? undefined
      : {
          tilt: prepareHumanFitTargetsTilt(target),
          across: humanFitTargetsAcross(target.normal.world),
        };
  return (r: IHumanFitTargetsReading): number[] => {
    const at: IHumanFitTargetsFrame = frame(r);
    const delta: IAutoMovieVector3 = error(at.point);
    const out: number[] =
      bound === undefined
        ? axes.map((axis: MissesOutAxis): number => delta[axis])
        : [Math.max(0, AutoMovieEngineVector3.length(delta) - bound)];
    if (turn !== undefined) {
      const e: IAutoMovieVector3 = turn(at.turn);
      out.push(e.x, e.y, e.z);
    }
    if (normal !== undefined) {
      const e: IAutoMovieVector3 = normal.tilt(at.turn);
      for (const axis of normal.across)
        out.push(AutoMovieEngineVector3.dot(e, axis));
    }
    return out;
  };
}

type MissesOutAxis = "x" | "y" | "z";
