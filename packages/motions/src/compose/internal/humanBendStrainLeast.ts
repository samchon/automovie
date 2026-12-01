import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";
import { HUMAN_BEND_STRAIN_UNMADE } from "./HUMAN_BEND_STRAIN_UNMADE";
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
/*
 * A certified lower bound of the strain `of` reads, from the shoulder's
 * angles alone, for a search that reads the hand's costly share only where
 * the bound cannot decide a comparison (`hingedSwivelAhead`'s deferred
 * deviation).
 * Parameter chain: The prepared chain.
 * Parameter rotation: The hand's world rotation; absent, the strain is the
 * shoulder's share alone and nothing is deferred.
 * Parameter neutral: The hanging arm's shoulder angles; null leaves the
 * shoulder's strain at 0.
 * Returns: The bound of a place from its shoulder angles, or null where the
 * hand's turn adds no strain.
 */
export function humanBendStrainLeast(
  chain: IHumanBendChain,
  rotation: IAutoMovieQuaternion | undefined,
  neutral: IHumanBendSearchAngles | null,
): ((u: IHumanBendSearchAngles) => number) | null {
  if (rotation === undefined) return null;
  const halves: IHumanBendStrainHalves = humanBendStrainHalvesOf(chain.prepared.upperDomain.constraint);
  return (u: IHumanBendSearchAngles): number =>
    Math.min(
      neutral === null
        ? 0
        : humanBendStrainShare(u.flexion - neutral.flexion, halves[0]) +
            humanBendStrainShare(u.abduction - neutral.abduction, halves[1]) +
            humanBendStrainShare(u.twist - neutral.twist, halves[2]),
      HUMAN_BEND_STRAIN_UNMADE,
    );
}
