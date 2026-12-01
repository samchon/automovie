import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanArmPhraseStrokePrimitive } from "./humanArmPhraseStrokePrimitive";

/*
 * A native contact stroke whose owner has checked the onset's dependencies.
 * Contact strokes never apply free-space extent. A native path can omit the
 * unused onset target or keep its own onset validation without solving a
 * second elbow. General stroke paths retain both callback observations.
 */
export function prepareHumanArmPhrasedStroke(
  props: IAutoMovieMotionHumanArmPhrase.IStrokeProps & IStrokeContact,
  validateOnset?: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => void,
): IAutoMovieMotionHumanPrimitive {
  return humanArmPhraseStrokePrimitive(props, validateOnset, true);
}

/*
 * A stroke's contact shares, given.
 */
interface IStrokeContact {
  contact: NonNullable<IAutoMovieMotionHumanArmPhrase.IStrokeProps["contact"]>;
}
