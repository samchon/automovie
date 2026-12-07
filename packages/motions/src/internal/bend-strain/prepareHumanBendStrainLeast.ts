import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanBendChain } from "../bend-search/IHumanBendChain";
import type { IHumanBendSearchAngles } from "../bend-search/IHumanBendSearchAngles";
import { HUMAN_BEND_STRAIN_UNMADE } from "./HUMAN_BEND_STRAIN_UNMADE";
import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";
import { humanBendStrainHalvesOf } from "./humanBendStrainHalvesOf";
import { humanBendStrainShare } from "./humanBendStrainShare";

/*
 * The strain of an elbow place that `AutoMovieMotionHumanBendSearch` ranks
 * places by, the terms `AutoMovieMotionHumanBend.solve` states: the shoulder's
 * angles from the hanging arm's, each over half its range, squared, and with a
 * hand rotation the forearm's and the wrist's shares of the turn the hand asks,
 * a place whose turn they cannot make ranking behind every place that makes
 * it.
 */
/**
 * Prepare a certified lower bound of the strain `of` reads.
 *
 * It reads the shoulder's angles alone, so a search reads the hand's costly
 * share only where the bound cannot decide a comparison
 * (`hingedSwivelAhead`'s deferred deviation).
 *
 * @param neutral The hanging arm's shoulder angles; null leaves the
 *   shoulder's strain at 0.
 * @returns The stage of the hand's world rotation that returns the bound of
 *   a place from its shoulder angles, or null where the hand's turn adds no
 *   strain: without a rotation, the strain is the shoulder's share alone and
 *   nothing is deferred.
 */
export function prepareHumanBendStrainLeast(
  chain: IHumanBendChain,
  neutral: IHumanBendSearchAngles | null,
): (
  rotation: IAutoMovieQuaternion | undefined,
) => ((u: IHumanBendSearchAngles) => number) | null {
  const halves: IHumanBendStrainHalves = humanBendStrainHalvesOf(
    chain.prepared.upperDomain.constraint,
  );
  // Without a hanging arm the shoulder strains nothing, so the bound is fixed.
  const resting: number = Math.min(0, HUMAN_BEND_STRAIN_UNMADE);
  const least: (u: IHumanBendSearchAngles) => number =
    neutral === null
      ? (): number => resting
      : (u: IHumanBendSearchAngles): number =>
          Math.min(
            humanBendStrainShare(u.flexion - neutral.flexion, halves[0]) +
              humanBendStrainShare(u.abduction - neutral.abduction, halves[1]) +
              humanBendStrainShare(u.twist - neutral.twist, halves[2]),
            HUMAN_BEND_STRAIN_UNMADE,
          );
  return (
    rotation: IAutoMovieQuaternion | undefined,
  ): ((u: IHumanBendSearchAngles) => number) | null =>
    rotation === undefined ? null : least;
}
