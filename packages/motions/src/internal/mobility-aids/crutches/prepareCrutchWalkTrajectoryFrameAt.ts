import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type { ICrutchWalkTrajectoryAdvance } from "./ICrutchWalkTrajectoryAdvance";
import { prepareAdvancing } from "./prepareAdvancing";

/*
 * A crutch's frame at an action second: planted, or on one minimum-jerk
 * advance between plants (Flash and Hogan 1985), lifted `LIFT` at its
 * middle.
 * Parameter moves: The crutch's advances.
 * Parameter start: Its staged frame.
 * Returns: The reader of the frame, world metres, from the seconds since the
 * walk's start.
 */
export function prepareCrutchWalkTrajectoryFrameAt(
  moves: readonly ICrutchWalkTrajectoryAdvance[],
  start: IAutoMovieRigidTransform,
): (t: number) => IAutoMovieRigidTransform {
  const holding: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstContaining<ICrutchWalkTrajectoryAdvance>
  > = AutoMovieEngineKeyframeSearch.prepareFirstContaining(moves);
  const ended: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      moves.length,
      (index: number): number => moves[index]!.end,
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const advancing: ReturnType<typeof prepareAdvancing> =
    prepareAdvancing(share);
  return (t: number): IAutoMovieRigidTransform => {
    const move: ICrutchWalkTrajectoryAdvance | undefined = holding(t);
    if (move === undefined) {
      const done: number = ended(t);
      return done === 0 ? start : moves[done - 1]!.floor[1];
    }
    const ratio: number = (t - move.start) / move.duration;
    return advancing(move, ratio, share(ratio));
  };
}
