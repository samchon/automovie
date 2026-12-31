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
  const to: number[] = [];
  for (const name of LEVELS) {
    const place = placeHumanHeight(way, heights[name]);
    if (place === null || (to.length && !(to[to.length - 1]! < place))) return null;
    to.push(place);
  }
  if (!(to[to.length - 1]! < hip.end)) return null;
  to.push(hip.end);
  return carryHumanForm(form, [...LEVELS.map((name) => hip[name]), hip.end], to);
}
