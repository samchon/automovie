import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A target with its point scaled about another point by the phrase's extent;
 * unchanged when the phrase states a contact, since a manner never moves a
 * goal on a solid place.
 */
export function prepareExtendHumanArmPhrase(
  props: Pick<IAutoMovieMotionHumanArmPhrase.IPhrase, "contact" | "manner">,
): (
  about: IAutoMovieVector3,
  target: IAutoMovieMotionHumanArmTarget.ITarget,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const extent: number = props.manner?.extent ?? 1;
  return props.contact !== undefined || extent === 1
    ? (
        _about: IAutoMovieVector3,
        target: IAutoMovieMotionHumanArmTarget.ITarget,
      ): IAutoMovieMotionHumanArmTarget.ITarget => target
    : (
        about: IAutoMovieVector3,
        target: IAutoMovieMotionHumanArmTarget.ITarget,
      ): IAutoMovieMotionHumanArmTarget.ITarget => ({
        ...target,
        point: AutoMovieEngineVector3.add(
          about,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(target.point, about),
            extent,
          ),
        ),
      });
}
