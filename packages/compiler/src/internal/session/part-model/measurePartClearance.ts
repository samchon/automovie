import type {
  IAutoMovieError,
  IAutoMoviePartBlocked,
  IAutoMoviePartClearance,
  IAutoMoviePartPlay,
  IAutoMoviePartUndecided,
  IAutoMovieResult,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsOpeningClearance } from "@automovie/kinematics";

import { finding } from "../../diagnostics/finding";
import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpenings } from "./IPlayedOpenings";
import { measurePartClearancePieces } from "./measurePartClearancePieces";

/**
 * Prove how near bodies of a finished motion come to an opening.
 *
 * Delegates continuous ordered piece extraction to {@link measurePartClearancePieces}
 * before reducing to a single clear, blocked, or undecided verdict.
 */
export function measurePartClearance(
  motion: IAutoMovieStagedMotion,
  openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings,
  bodyIndexById?: ReadonlyMap<string, number>,
): IAutoMoviePartPlay["clearance"] {
  const numbers: ReadonlyMap<string, number> =
    bodyIndexById ?? new Map(motion.bodies.map(({ id }, i) => [id, i]));
  const measure = AutoMovieKinematicsOpeningClearance.prepare();
  return (input) =>
    reducePieces(
      measurePartClearancePieces({
        until: "whole",
        motion,
        openings,
        numbers,
        measure,
        input,
      }),
      input,
    );
}

function reducePieces(
  pieces: AutoMovieKinematicsOpeningClearance.IResult,
  input: IAutoMoviePartPlay.IClearanceInput,
): IAutoMovieResult<
  IAutoMoviePartClearance,
  IAutoMovieError,
  IAutoMoviePartUndecided | null
> {
  if (!pieces.admitted) {
    return { success: false, value: null, errors: pieces.errors };
  }
  const { from, to, gap } = input;
  const basis = { interval: [from, to], shape: "proxy" } as const;
  let deepest: AutoMovieKinematicsOpeningClearance.IBlockedPiece | undefined;
  for (const group of [pieces.blocked, pieces.points ?? []]) {
    for (const candidate of group) {
      if (candidate.start === candidate.end && !(candidate.start >= from && candidate.start < to)) continue;
      if (!deepest || candidate.gapUpperBound < deepest.gapUpperBound ||
          (candidate.gapUpperBound === deepest.gapUpperBound &&
            (candidate.gapUpperBoundExclusive && !deepest.gapUpperBoundExclusive ||
              (!!candidate.gapUpperBoundExclusive === !!deepest.gapUpperBoundExclusive &&
                candidate.order !== undefined && deepest.order !== undefined && candidate.order < deepest.order))))
        deepest = candidate;
    }
  }
  if (deepest) {
    const blocked: IAutoMoviePartBlocked = {
      type: "blocked",
      pair: deepest.pair,
      bracket: [deepest.start, deepest.end],
      witness: deepest.witness,
      gapUpperBound: deepest.gapUpperBound,
      ...(deepest.gapUpperBoundExclusive && { gapUpperBoundExclusive: true as const }),
      ...basis,
    };
    return { success: true, value: blocked };
  }
  if (pieces.undecided.length === 0) {
    return {
      success: true,
      value: {
        type: "clear",
        minimumLowerBound: pieces.minimumLowerBound,
        ...basis,
      },
    };
  }
  const firstOpen = pieces.undecided[0]!;
  const bracket: readonly [number, number] = [firstOpen.start, firstOpen.end];
  return {
    success: false,
    value: { type: "undecided", bracket, reason: firstOpen.reason, ...basis },
    errors: [
      ...pieces.errors,
      finding(
        "unsupported",
        [],
        [],
        [...bracket],
        `Proof that the bodies keep ${gap} m`,
        `Between ${bracket[0]} and ${bracket[1]} s the distance is not decided: ${REASONS[firstOpen.reason]}`,
        "Ask for a shorter time or another gap, or give the bodies solids that can be measured.",
      ),
    ],
  };
}

const REASONS: Readonly<Record<IAutoMoviePartUndecided["reason"], string>> = {
  budget: "the poses that a proof may place are used up.",
  unsupported: "one of the solids has no distance, or its motion no bound.",
  unresolved: "the distance is not known more finely than it differs from the gap.",
};
