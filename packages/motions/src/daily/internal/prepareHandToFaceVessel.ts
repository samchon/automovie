import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TOUCH_UPRIGHT_SPAN } from "../../internal/touch-placement/HUMAN_TOUCH_UPRIGHT_SPAN";
import { HUMAN_TOUCH_UPRIGHT_STEP } from "../../internal/touch-placement/HUMAN_TOUCH_UPRIGHT_STEP";
import type { IHumanDrinkingPool } from "../../internal/touch-placement/drinking/IHumanDrinkingPool";
import { chooseHumanTouchStance } from "../../internal/touch-placement/chooseHumanTouchStance";
import { prepareHumanDrinkingPool } from "../../internal/touch-placement/drinking/prepareHumanDrinkingPool";
import { prepareHumanTouchDrinkDrinking } from "../../internal/touch-placement/drinking/prepareHumanTouchDrinkDrinking";
import type { handToFaceVessel } from "./handToFaceVessel";

/*
 * The first side whose drink is admitted.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter sides: The effectors of the rim's sides, in the order tried
 * (`HumanHeld.sides`).
 * Returns: For the posture the arm is solved on at the region, the region,
 * the elbow's hint each candidate starts from (world) and where the vessel is
 * held while the drinker drinks, the side and its drink.
 * When no side admits a drink: the first side's reach
 * refusal, naming every other side's after it; any other refusal at once.
 */
export function prepareHandToFaceVessel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  sides: readonly IAutoMovieMotionHumanTouchEffector.IEffector[],
): (
  posture: IAutoMovieMotionHumanPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, OfPlace>,
  hint: IAutoMovieVector3,
  after: IAutoMovieMotionHumanTouchDrink.IAfter,
) => handToFaceVessel.IVessel {
  // The hand's turn at the lips is the facing less the side, so with the
  // sides spaced evenly round the rim (`HumanHeld.SIDES`) the facings need
  // cover only half the turn between two neighbouring sides, rounded up to
  // the facings' step; head on stays the first tried.
  const span: number =
    HUMAN_TOUCH_UPRIGHT_STEP *
    Math.ceil(180 / sides.length / HUMAN_TOUCH_UPRIGHT_STEP - 1e-9);
  const facings: number = Math.min(span, HUMAN_TOUCH_UPRIGHT_SPAN);
  const poolOf: ReturnType<typeof prepareHumanDrinkingPool> =
    prepareHumanDrinkingPool(body, side, sides.length, facings);
  const candidates: ICandidate[] = sides.map(
    (effector: IAutoMovieMotionHumanTouchEffector.IEffector): ICandidate => ({
      effector,
      drinking: prepareHumanTouchDrinkDrinking(body, side, effector),
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, OfPlace>,
    hint: IAutoMovieVector3,
    after: IAutoMovieMotionHumanTouchDrink.IAfter,
  ): handToFaceVessel.IVessel => {
    const pool: IHumanDrinkingPool = poolOf(posture);
    // The nearest arm of the sides tried before, handed to the next side.
    let nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined;
    // The rim's sides are the law's candidates in their order; the first one
    // the drinking arm reaches is drunk from
    // (`chooseHumanTouchStance`).
    return chooseHumanTouchStance<ICandidate, handToFaceVessel.IVessel>({
      candidates,
      reach: ({ effector, drinking }: ICandidate): handToFaceVessel.IVessel => {
        const searched: ReturnType<typeof drinking> = drinking(
          posture,
          place,
          hint,
          after,
          pool,
          nearest,
        );
        nearest = searched.nearest;
        if (searched.refused !== undefined) throw searched.refused;
        return { effector, drink: searched.drink! };
      },
    });
  };
}

/*
 * One side of the rim: its effector and the search that drinks with it.
 */
interface ICandidate {
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;
  drinking: ReturnType<typeof prepareHumanTouchDrinkDrinking>;
}

/*
 * The alternatives of `OfPlace`'s site.
 */
type OfPlace = "point" | "normal";
