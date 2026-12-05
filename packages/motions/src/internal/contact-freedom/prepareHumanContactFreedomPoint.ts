import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactFreedomUnresolved } from "../../internal/contact-freedom/humanContactFreedomUnresolved";
import { prepareHumanContactFreedomCone } from "../../internal/contact-freedom/prepareHumanContactFreedomCone";
import { prepareHumanContactFreedomTwisted } from "../../internal/contact-freedom/prepareHumanContactFreedomTwisted";

/**
 * The site's point moved by the hand's free slide: what the contact's miss
 * is read against. A palm on a ball (`ISphere.round`) moves round the
 * ball's centre, which lies `radius` along the asked palm normal from the
 * site, to where the hand's palm normal points, turned no further than the
 * band; a grip on a bar (`ICylinder.slide`) moves along the bar's axis to
 * the contact's own place along it, clamped to the slide. Every other
 * freedom holds the site's point. The miss's linearisation reads this
 * function by finite differences (`prepareReadHumanArmTrajectorySiteError`), so its
 * dependence on the hand is in the model.
 * Parameter site: The site's point, world metres.
 * Parameter asked: The site's asked world rotation; none holds the point.
 * Parameter freedom: The contact's freedom.
 * Returns: The reader of the point the contact is read against, world metres,
 * at the hand's contact, world metres, and the hand's world rotation.
 */
export function prepareHumanContactFreedomPoint(
  site: IAutoMovieVector3,
  asked: IAutoMovieQuaternion | undefined,
  freedom: IAutoMovieMotionContactFreedom | undefined,
): (pad: IAutoMovieVector3, hand: IAutoMovieQuaternion) => IAutoMovieVector3 {
  if (freedom === undefined || asked === undefined)
    return (): IAutoMovieVector3 => site;
  if (freedom.type === "path")
    return (): IAutoMovieVector3 => {
    throw humanContactFreedomUnresolved();
  };
  if (freedom.type === "sphere" && freedom.round !== undefined) {
    const wanted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      freedom.normal,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      site,
      AutoMovieEngineVector3.scale(wanted, freedom.round.radius),
    );
    const { normal }: typeof freedom = freedom;
    const { radius }: NonNullable<typeof freedom.round> = freedom.round;
    const cone: ReturnType<typeof prepareHumanContactFreedomCone> =
      prepareHumanContactFreedomCone(freedom.round.band);
    return (
      _pad: IAutoMovieVector3,
      hand: IAutoMovieQuaternion,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        centre,
        AutoMovieEngineVector3.scale(
          cone(wanted, AutoMovieEngineQuaternion.rotateVector(hand, normal)),
          radius,
        ),
      );
  }
  if (freedom.type === "ring") {
    // The contact goes round the centre by the hand's turn about the axis.
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      site,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(asked, freedom.inward),
        freedom.radius,
      ),
    );
    const twisted: ReturnType<typeof prepareHumanContactFreedomTwisted> =
      prepareHumanContactFreedomTwisted(freedom.axis, freedom.arc);
    const back: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(asked);
    const spoke: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      site,
      centre,
    );
    return (
      _pad: IAutoMovieVector3,
      hand: IAutoMovieQuaternion,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(twisted(asked, hand), back),
          spoke,
        ),
      );
  }
  if (freedom.type === "cylinder" && freedom.slide !== undefined) {
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      freedom.axis,
    );
    const { ahead, back }: NonNullable<typeof freedom.slide> = freedom.slide;
    return (pad: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        site,
        AutoMovieEngineVector3.scale(
          along,
          Math.min(
            ahead,
            Math.max(
              -back,
              AutoMovieEngineVector3.dot(
                AutoMovieEngineVector3.subtract(pad, site),
                along,
              ),
            ),
          ),
        ),
      );
  }
  return (): IAutoMovieVector3 => site;
}
