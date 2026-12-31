import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import { HUMAN_NAIL_SECTIONS } from "./HUMAN_NAIL_SECTIONS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import { fitHumanBandSections } from "./fitHumanBandSections";
import { humanSectionPlaces } from "./humanSectionPlaces";
import { layHumanDigitSkin } from "./layHumanDigitSkin";
import { placeHumanSketches } from "./placeHumanSketches";
import { readHumanDigitPoint } from "./readHumanDigitPoint";

/**
 * Read the drawn skin of a digit at single points.
 *
 * Space the sections on the finished skin. A bearing beside the nail bank
 * can travel farther than either the dorsal or the lateral meridian.
 *
 * @param from First place, clear of the hand or the foot.
 * @param to Last place before the round end closes in a point.
 * @param step Way between two sections on the longest chord, in millimetres.
 */
export function readHumanDigitSkin(
  tube: IHumanLimbTube, nail: IHumanNail, [from, to]: readonly [number, number], step: number,
  accuracyMm?: number,
): readHumanDigitSkin.IReader {
  const at: IHumanLimbTube["at"] = readHumanDigitPoint(tube, nail, layHumanDigitSkin(tube, nail));
  const supports: number[] = humanSectionPlaces(tube.reach, [
    ...(tube.tapes ?? []), ...(tube.supports ?? []),
    ...HUMAN_NAIL_SECTIONS.places.map((share) => nail.placeAt(share)),
  ]);
  const band = tube.reach.band;
  const rows: AutoMovieVector3Tuple[][] = [];
  const inside: boolean = band !== undefined && from < Math.max(band.from, band.to) && to > Math.min(band.from, band.to);
  const places: number[] = placeHumanSketches.across(
    { reach: tube.reach, at }, HUMAN_DIGIT_TURNS, step, [from, to], supports,
    inside ? (_, row) => rows.push(row) : undefined, true,
  );
  if (inside) fitHumanBandSections(band, places, rows, (place, i) => at(place, HUMAN_DIGIT_TURNS[i]!), undefined, accuracyMm);
  return { places, at };
}

export namespace readHumanDigitSkin {
  export interface IReader {
    /** Places about one step apart over the skin, by which rings are spread along the digit. */
    readonly places: readonly number[];
    /** Skin at a place, in a direction in degrees. */
    at(place: number, turn: number): AutoMovieVector3Tuple;
  }
}
