import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import type { ILimbOffer } from "./ILimbOffer";
import { prepareLimbCapsules } from "./prepareLimbCapsules";

/**
 * Offer a limb's capsules to the film's contact search, which stops the limb
 * where it first meets another performer and lets it ride the body it met.
 *
 * The limb stays offered for the default `weapon.tail` past its end. It is one
 * weapon of three capsules, so its first carries the strike's record and how
 * much its preparation shows.
 *
 * @param context The performer.
 * @param offer The limb and its window.
 * @returns The part that carries the capsules.
 */
export function prepareLimbOffer(
  context: IAutoMovieMotionHumanActionContext,
  { limb, start, end, record, telegraph }: ILimbOffer,
): IAutoMovieMotionHumanPreparedPart {
  const tail: IAutoMovieMotionHumanDefault.INumbered = defaultsNumber(context, {
    key: "weapon.tail",
  });
  const ride: string = `weapon.${limb}`;
  return prepareHumanPart({
    weapons: prepareLimbCapsules(
      context.body,
      limb,
      start,
      end + tail.value,
    ).map(
      (
        capsule: IAutoMovieMotionHumanPreparedWeapon,
        i: number,
      ): IAutoMovieMotionHumanPreparedWeapon => ({
        ...capsule,
        rides: [ride],
        ...(i !== 0 || record === undefined ? {} : { record }),
        ...(i !== 0 || telegraph === undefined ? {} : { telegraph }),
      }),
    ),
    modifiers: [ride],
    defaults: [tail.use],
  });
}
