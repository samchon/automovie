import type {
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";

/** The measures that the surveys give a person of this sex and stature, of whom nothing else is known. */
export function predictHumanMeasures(
  { body }: Pick<IAutoMovieHumanParameters, "body">,
): Required<Pick<IAutoMovieHumanParameters, "body" | "head" | "extremities">> {
  const { sex, stature } = body.anatomy;
  const known: Pick<IAutoMovieHumanParameters, "body"> = {
    body: {
      anatomy: {
        ...(sex === undefined ? {} : { sex }),
        ...(stature === undefined ? {} : { stature }),
      },
    },
  };
  // Both laws fill every measure of the head that they do not find.
  const blank: IAutoMovieHumanParameters = {
    ...known,
    head: {} as IAutoMovieHumanHeadIdentity,
  };
  const definition: IHumanBodyDefinition = humanBodyAnatomyPrepare(blank);
  const hand: IAutoMovieHumanHandMeasures = definition.hand("left");
  const foot: IAutoMovieHumanFootFrame.IDimensions = definition.foot("left");
  const hands = (): NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"] =>
    ({
      handLength: hand.length,
      palmLength: hand.palm,
      thumbLength: hand.thumb,
      handBreadth: hand.breadth,
    });
  const feet = (): NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] =>
    ({
      footLength: foot.length,
      footBreadth: foot.breadth,
      ankleHeight: foot.ankle,
    });
  return {
    body: { anatomy: definition.measures },
    head: humanHeadAnatomyResolve(blank, definition.measures),
    extremities: {
      hands: { left: hands(), right: hands() },
      feet: { left: feet(), right: feet() },
    },
  };
}
