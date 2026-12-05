import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { ICrutchWalkTrajectoryAdvance } from "./ICrutchWalkTrajectoryAdvance";
import { placePoint } from "./placePoint";
import { prepareAdvancing } from "./prepareAdvancing";

/** Prepare the grip chords so a hand samples only the active crutch frame. */
export function prepareCrutchWalkTrajectoryGripOffset(
  moves: readonly ICrutchWalkTrajectoryAdvance[],
  grip: IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  const legs: readonly ICrutchWalkTrajectoryGripped[] = moves.map(
    (move: ICrutchWalkTrajectoryAdvance): ICrutchWalkTrajectoryGripped => ({
      ...move,
      chord: AutoMovieEngineVector3.prepareLerp(
        placePoint(move.floor[0], grip),
        placePoint(move.floor[1], grip),
      ),
    }),
  );
  const holding: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstContaining<ICrutchWalkTrajectoryGripped>
  > = AutoMovieEngineKeyframeSearch.prepareFirstContaining(legs);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const advancing: ReturnType<typeof prepareAdvancing> =
    prepareAdvancing(share);
  return (t: number): IAutoMovieVector3 => {
    const leg: ICrutchWalkTrajectoryGripped | undefined = holding(t);
    if (leg === undefined) return STILL;
    const ratio: number = (t - leg.start) / leg.duration;
    const blend: number = share(ratio);
    return AutoMovieEngineVector3.subtract(
      placePoint(advancing(leg, ratio, blend), grip),
      leg.chord(blend),
    );
  };
}

/** One advance with the lerp of its grip between the floor frames. */
interface ICrutchWalkTrajectoryGripped extends ICrutchWalkTrajectoryAdvance {
  chord: (blend: number) => IAutoMovieVector3;
}

/** A planted grip is already on its support chord. */
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
