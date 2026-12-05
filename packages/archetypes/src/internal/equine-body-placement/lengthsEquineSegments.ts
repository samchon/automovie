import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import type { IQuadrupedProportionsLengths } from "../quadruped-anatomy/IQuadrupedProportionsLengths";

import type { IEquineSegmentsBreed } from "./IEquineSegmentsBreed";
import { EQUINE_SEGMENTS_BREEDS } from "./EQUINE_SEGMENTS_BREEDS";

/**
 * The bone lengths of an equid of a breed, as fractions of the height at the
 * withers: the horse's (`createHorse.LENGTHS`), each measured one scaled by
 * the breed's measure over its withers height against the Thoroughbred's.
 *
 * The horse's fractions were measured on Thoroughbreds (Kubo et al. 1992;
 * Matsuura et al. 2008), so the Thoroughbred's surface measure stands for the
 * bone the fraction measures, and the breed's own measure scales it: the
 * radius by the forearm, the cannons by the cannons, the digits by the
 * pastern and hoof, the tibia by the gaskin and the trunk by the back. The
 * humerus and the femur are measured by no source read (searched: Brooks et
 * al. 2010, which measures neither; pony, donkey and mule osteometry and
 * segment studies, none found), so they keep the horse's fractions:
 * provisional.
 * Parameter breed: The breed.
 * Returns: The bone fractions, in `createHorse.LENGTHS`'s form.
 */
export function lengthsEquineSegments(
  breed: IEquineSegmentsBreed,
): Readonly<IQuadrupedProportionsLengths> {
  const reference: IEquineSegmentsBreed = EQUINE_SEGMENTS_BREEDS.thoroughbred;
  function ratio(measure: keyof Omit<IEquineSegmentsBreed, "n" | "withers">): number {
    return (
      breed[measure] /
      breed.withers /
      (reference[measure] / reference.withers)
    );
  }
  return {
    fore: [
      AutoMovieArchetypeHorse.LENGTHS.fore[0],
      AutoMovieArchetypeHorse.LENGTHS.fore[1] * ratio("forearm"),
      AutoMovieArchetypeHorse.LENGTHS.fore[2] * ratio("foreCannon"),
      AutoMovieArchetypeHorse.LENGTHS.fore[3] * ratio("foreDigit"),
    ],
    hind: [
      AutoMovieArchetypeHorse.LENGTHS.hind[0],
      AutoMovieArchetypeHorse.LENGTHS.hind[1] * ratio("gaskin"),
      AutoMovieArchetypeHorse.LENGTHS.hind[2] * ratio("hindCannon"),
      AutoMovieArchetypeHorse.LENGTHS.hind[3] * ratio("hindDigit"),
    ],
    trunk: AutoMovieArchetypeHorse.LENGTHS.trunk * ratio("back"),
  };
}
