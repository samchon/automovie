import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanContactFreedomUnresolved } from "../../internal/contact-freedom/humanContactFreedomUnresolved";
import { prepareHumanContactFreedomTwisted } from "../../internal/contact-freedom/prepareHumanContactFreedomTwisted";
import type { Turned } from "./Turned";
import { prepareBetween } from "./prepareBetween";
import { prepareSwung } from "./prepareSwung";
import { tangent } from "./tangent";

/**
 * The asked rotation turned by the hand's free turns: what the hand's swing
 * is read against. A free twist about an axis is the hand's turn off the
 * asked rotation, `conj(asked) hand`, projected on the axis with its scalar
 * part and normalised (swing–twist decomposition, Dobrowolski 2015,
 * "Swing-twist decomposition in Clifford algebra", arXiv:1506.05481), the
 * twist that leaves the least angle between the two; a bounded twist is
 * clamped to its bounds. A hook takes its twist about the bar, then its
 * bounded diagonal about the palm's normal. The axes are in the hand's
 * frame, so a turned rotation is `asked twist`.
 * Parameter freedom: The contact's freedom; the whole frame held when absent.
 * Returns: The reader of the rotation the hand's turn is read against, at the
 * site's asked world rotation and the hand's world rotation.
 */
export function prepareHumanContactFreedomHeld(
  freedom: IAutoMovieMotionContactFreedom | undefined,
): Turned {
  if (freedom === undefined)
    return (asked: IAutoMovieQuaternion): IAutoMovieQuaternion => asked;
  switch (freedom.type) {
    case "fixed":
      return (asked: IAutoMovieQuaternion): IAutoMovieQuaternion => asked;
    case "sphere": {
      const twisted: Turned = prepareHumanContactFreedomTwisted(
        freedom.normal,
        undefined,
      );
      if (freedom.round === undefined) return twisted;
      const swung: Turned = prepareSwung(freedom.normal, freedom.round.band);
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => twisted(swung(asked, hand), hand);
    }
    case "cylinder":
      return prepareHumanContactFreedomTwisted(freedom.axis, undefined);
    case "slab":
      return prepareHumanContactFreedomTwisted(freedom.normal, freedom.turn);
    case "hook": {
      const round: Turned = prepareHumanContactFreedomTwisted(
        freedom.axis,
        undefined,
      );
      const diagonal: Turned = prepareHumanContactFreedomTwisted(
        freedom.across,
        { from: -freedom.diagonal, to: freedom.diagonal },
      );
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => diagonal(round(asked, hand), hand);
    }
    case "ring": {
      // Round the ring's axis within the arc, then the roll about the rim.
      const round: Turned = prepareHumanContactFreedomTwisted(
        freedom.axis,
        freedom.arc,
      );
      const roll: Turned = prepareHumanContactFreedomTwisted(
        tangent(freedom),
        undefined,
      );
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => roll(round(asked, hand), hand);
    }
    case "path":
      return (): IAutoMovieQuaternion => {
        throw humanContactFreedomUnresolved();
      };
    case "cone": {
      // The line swung into the cone toward the hand's, then its free turn.
      const between: Turned = prepareBetween(
        freedom.axis,
        freedom.from,
        freedom.to,
      );
      const twisted: Turned = prepareHumanContactFreedomTwisted(
        freedom.axis,
        undefined,
      );
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => twisted(between(asked, hand), hand);
    }
  }
}
