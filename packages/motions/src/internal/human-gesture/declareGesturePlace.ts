import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGestureArm } from "./IGestureArm";

/**
 * State a gesturing hand's frame, its palm along +Y and its fingers along +Z,
 * at its place or an excursion away from it.
 */
export function declareGesturePlace(
  arm: Pick<IGestureArm, "fingers" | "palm">,
  place: IAutoMovieMotionHumanGesture.IPlace,
  side: AutoMovieHumanSide,
  excursion?: IExcursion,
): IAutoMovieMotionFrameTargetProportional {
  const out: number = side === "left" ? 1 : -1;
  const centre: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: mirrored(place.out),
    y: place.up,
    z: place.forward,
    facing: { z: direction(arm.fingers), y: direction(arm.palm) },
  };
  if (excursion === undefined) return centre;
  const by: IAutoMovieVector3 = direction(excursion.by);
  return { ...centre, x: away(by.x), y: away(by.y), z: away(by.z) };

  function away(
    share: number,
  ): IAutoMovieMotionFrameTargetProportional.IDistance {
    return {
      from: centre,
      shares: { upperArm: share, forearm: share },
      ...(excursion!.factor === undefined ? {} : { factor: excursion!.factor }),
    };
  }

  function direction(
    components: IAutoMovieMotionHumanHand.IExplicitComponents,
  ): IAutoMovieVector3 {
    return {
      x: out * components.out,
      y: components.up,
      z: components.forward,
    };
  }

  function mirrored(
    distance: IAutoMovieMotionFrameTargetProportional.IDistance,
  ): IAutoMovieMotionFrameTargetProportional.IDistance {
    return {
      ...distance,
      ...(distance.shares === undefined
        ? {}
        : {
            shares: Object.fromEntries(
              Object.entries(distance.shares).map(
                ([measure, share]): [string, number] => [measure, out * share],
              ),
            ),
          }),
      ...(distance.metres === undefined
        ? {}
        : { metres: out * distance.metres }),
    };
  }
}

/** A movement away from the hand's place. */
interface IExcursion {
  /** The movement in arm lengths, the upper arm and the forearm together. */
  by: IAutoMovieMotionHumanHand.IExplicitComponents;

  /** A factor on it that varies between performances; none when absent. */
  factor?: IAutoMovieMotionHumanVariation.IRange;
}
