import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHipHeights } from "./IHumanHipHeights";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { placeHumanHeight } from "./placeHumanHeight";

/** The levels from the crotch to the waist that a person has heights for, upwards. */
const LEVELS = ["crotch", "seat", "highHip", "waist"] as const;

/**
 * Take the levels of the hip and the waist in the trunk's form to the person's own heights.
 *
 * Sections, soft parts and ends between two levels keep their share of the way, and nothing
 * moves past the end that the form names. Bones stay with the joints.
 *
 * @param way Points between which the places of the form are counted, in millimetres.
 * @returns The form on the person, or `null` where the levels would lie in another order. A form without these levels stays as it is.
 */
export function layHumanHipLevels(form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], heights: IHumanHipHeights): IHumanLimbForm | null {
  const { hip, reach } = form;
  if (!hip) return form;
  const from: readonly number[] = [...LEVELS.map((name) => hip[name]), hip.end];
  const to: readonly (number | null)[] = [...LEVELS.map((name) => placeHumanHeight(way, heights[name])), hip.end];
  if (!isRising(to)) return null;
  const carry = (place: number): number => {
    if (place >= hip.end) return place;
    // The stretch the place lies in. A place before the first level counts to the first stretch.
    const i: number = Math.max(0, from.findIndex((level) => place < level) - 1);
    return to[i]! + (to[i + 1]! - to[i]!) * (place - from[i]!) / (from[i + 1]! - from[i]!);
  };
  return {
    ...form,
    hip: { ...hip, crotch: carry(hip.crotch), seat: carry(hip.seat), highHip: carry(hip.highHip), waist: carry(hip.waist) },
    stations: form.stations.map((station) => ({ ...station, place: carry(station.place) })),
    swellings: Object.fromEntries(Object.entries(form.swellings).map(([name, swelling]) =>
      [name, swelling.tissue === "bone" ? swelling : { ...swelling, place: carry(swelling.place) }])),
    reach: {
      ...reach, from: carry(reach.from), root: carry(reach.root),
      ...(reach.round && { round: reach.round.map((end) => ({ ...end, from: carry(end.from), to: carry(end.to) })) }),
    },
  };
}

function isRising(places: readonly (number | null)[]): places is readonly number[] {
  return places.every((place, i) => place !== null && (i === 0 || places[i - 1]! < place));
}
