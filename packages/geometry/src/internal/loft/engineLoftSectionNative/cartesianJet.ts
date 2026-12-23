
import type { Direction } from "./Direction";
import { polarPhase } from "./polarPhase";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

/**
 * Convert a radial Hessian along a ray to Cartesian vectors.
 *
 * The Hessian is `[r, s, phi, ss, sphi, phiphi]`.
 */
export function cartesianJet(
  at: Direction,
  radial: readonly number[],
): IAutoMovieLoftSectionJet {
  const value: IAutoMovieLoftSectionPhase = polarPhase(at, [
    radial[0]!,
    radial[2]!,
    radial[5]!,
  ]);
  return {
    ...value,
    s: [radial[1]! * at.radial[0], radial[1]! * at.radial[1]],
    ss: [radial[3]! * at.radial[0], radial[3]! * at.radial[1]],
    st: [
      radial[4]! * at.radial[0] + radial[1]! * at.turn[0],
      radial[4]! * at.radial[1] + radial[1]! * at.turn[1],
    ],
  };
}
