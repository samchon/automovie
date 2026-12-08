import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Time a stadium wave: when each seated member rises, peaks and sits.
 */
export function groupWave(
  props: IAutoMovieMotionHumanGroup.IWave,
): readonly IAutoMovieMotionHumanGroup.IRaised[] {
  const speed: number = AutoMovieMotionHumanRefusal.Bound.above(
    "speed",
    props.speed ?? 12,
    0,
    "m/s",
  );
  const width: number = AutoMovieMotionHumanRefusal.Bound.above(
    "width",
    props.width ?? 9,
    0,
    "m",
  );
  const duration: number = width / speed;
  const midpoint: number = duration / 2;
  return props.ensemble.members.map(
    (
      member: IAutoMovieMotionHumanEnsemble.IMember,
    ): IAutoMovieMotionHumanGroup.IRaised => {
      const distance: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(member.place.at, props.from),
        props.direction,
      );
      const rise: number = props.time + Math.max(0, distance) / speed;
      return {
        member: member.index,
        rise,
        peak: rise + midpoint,
        down: rise + duration,
      };
    },
  );
}
