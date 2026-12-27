import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHipHeights } from "./IHumanHipHeights";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { carryHumanForm } from "./carryHumanForm";
import { placeHumanHeight } from "./placeHumanHeight";

/** The levels from the crotch to the waist that a person has heights for, upwards. */
const LEVELS = ["crotch", "seat", "highHip", "waist"] as const;

/**
 * Take the levels of the hip and the waist in the trunk's form to the person's own heights.
 * Nothing moves past the end that the form names.
 *
 * @param way Points between which the places of the form are counted, in millimetres.
 * @returns The form on the person, or `null` where the levels would lie in another order. A form without these levels stays as it is.
 */
export function layHumanHipLevels(
  form: IHumanLimbForm,
  way: readonly AutoMovieVector3Tuple[],
  heights: IHumanHipHeights,
): IHumanLimbForm | null {
  const { hip } = form;
  if (!hip) return form;
  const to: readonly (number | null)[] = [
    ...LEVELS.map((name) => placeHumanHeight(way, heights[name])),
    hip.end,
  ];
  return isRising(to)
    ? carryHumanForm(form, [...LEVELS.map((name) => hip[name]), hip.end], to)
    : null;
}

function isRising(
  places: readonly (number | null)[],
): places is readonly number[] {
  return places.every(
    (place, i) => place !== null && (i === 0 || places[i - 1]! < place),
  );
}
