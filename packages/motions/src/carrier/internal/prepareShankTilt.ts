import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * How far a shank leans forward from vertical, degrees, for an ankle at a point
 * below a hip, with the knee bent forward in the plane of the facing: the
 * two-link leg's closed form. A law that moves an ankle turns the foot by the
 * change of this lean, so the ankle keeps its angle and a foot that bears
 * nothing never dorsiflexes past what it held.
 * Parameter body: The leg's lengths.
 * Returns: A reader of the lean for a hip joint, an ankle and a unit horizontal
 * facing, all world metres: the shank's forward lean from the vertical, degrees,
 * within a right angle either way, positive with the knee ahead of the ankle.
 */
export function prepareShankTilt(
  body: prepareShankTilt.ILeg,
): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  facing: IAutoMovieVector3,
) => number {
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const reach: number = thigh + shank;
  const fold: number = Math.abs(thigh - shank);
  const thighSquare: number = thigh * thigh;
  const shankSquare: number = shank * shank;
  const double: number = 2 * thigh;
  return (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    facing: IAutoMovieVector3,
  ): number => {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      ankle,
      hip,
    );
    const forward: number = AutoMovieEngineVector3.dot(offset, facing);
    const down: number = offset.y;
    const span: number = Math.min(
      reach,
      Math.max(fold, Math.hypot(forward, down)),
    );
    const toward: number = Math.atan2(forward, -down);
    const opening: number = Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          (thighSquare + span * span - shankSquare) / (double * span),
        ),
      ),
    );
    const kneeForward: number = thigh * Math.sin(toward + opening);
    const kneeDown: number = -thigh * Math.cos(toward + opening);
    // Read against the vertical either way, so a shank folded above its
    // ankle, as a leg swung over a saddle folds, leans at most a right angle
    // and turns through it without a jump.
    return (
      Math.atan2(kneeForward - forward, Math.abs(kneeDown - down)) /
      AutoMovieEngineQuaternion.DEG2RAD
    );
  };
}

/*
 * Companion types of prepareShankTilt.
 */
export namespace prepareShankTilt {
  /*
   * What the lean reads of a body: its leg's two lengths.
   */
  export interface ILeg {
    /*
     * The thigh and shank lengths, metres.
     */
    measure: Pick<IAutoMovieBodyMeasure, "thigh" | "shank">;
  }
}
