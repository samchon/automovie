import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanArmConstructionExpected } from "../arm/arm-construction/humanArmConstructionExpected";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanFootDimensionsExpected } from "../foot/foot-frame/humanFootDimensionsExpected";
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
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(blank);
  const own: AutoMovieHumanSex = measures.sex;
  const hand: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(
    measures.stature,
    measures.handCircumference,
    own,
    1,
  );
  const foot: IAutoMovieHumanFootFrame.IDimensions = humanFootDimensionsExpected(
    measures.stature,
    own === "female" ? 1 : -1,
    1,
  );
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
    body: { anatomy: measures },
    head: humanHeadAnatomyResolve(blank, measures),
    extremities: {
      hands: { left: hands(), right: hands() },
      feet: { left: feet(), right: feet() },
    },
  };
}
