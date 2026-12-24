import type { ILevelGroup } from "./ILevelGroup";
import type { IMassLevel } from "./IMassLevel";
import type { IMassLevelProgram } from "./IMassLevelProgram";
import type { IMassPiece } from "./IMassPiece";
import type { IMassSize } from "./IMassSize";
import type { IMassSolution } from "./IMassSolution";
import type { IMassSpan } from "./IMassSpan";
import type { IMassStep } from "./IMassStep";
import { boundMassPress } from "./boundMassPress";
import { meetMassWishes } from "./meetMassWishes";
import { restMassLevel } from "./restMassLevel";
import { solveMassWishes } from "./solveMassWishes";
import { splitMassSpans } from "./splitMassSpans";
import { stateMassPiece } from "./stateMassPiece";
import { statePressRows } from "./statePressRows";
import { stepMassPiece } from "./stepMassPiece";

/** Part of the tolerance that an integration may take. */
const PART: number = 1 / 8;

/**
 * Find the level movement of a mass whose height is known.
 *
 * First the load presses where the contacts are pressed by habit and every wish is met.
 * If that is impossible the whole contacts count, and only then the wishes yield to them,
 * the weakest rank first.
 *
 * @returns `null` where the place of the load alone does not give a movement. The form with
 *   whole forces and moments then finds one, or the nearest.
 */
export function solveMassLevel(
  group: ILevelGroup,
  heights: readonly IMassSpan[],
  size: IMassSize,
  tolerance: number,
): IMassLevel | null {
  const rest: IMassLevel | undefined = restMassLevel(
    group,
    heights.map((span) => stateMassPiece(group, span)),
    tolerance,
  );
  if (rest) return rest;
  const spans: readonly IMassSpan[] | null = splitMassSpans(
    group,
    heights,
    tolerance,
  );
  if (!spans) return null;
  const pieces: readonly IMassPiece[] = spans.map((span) =>
    stateMassPiece(group, span),
  );
  const steps: readonly ((at: number) => IMassStep)[] = pieces.map((piece) =>
    stepMassPiece(piece, PART * tolerance),
  );

  function read(
    { presses }: IMassLevelProgram,
    { values }: IMassSolution,
    bounds: IMassLevel["bounds"],
  ): IMassLevel {
    const point = (unknown: number): readonly [number, number] => [
      values[unknown]!,
      values[unknown + 1]!,
    ];
    return {
      pieces,
      steps,
      bounds,
      states: Array.from({ length: pieces.length + 1 }, (_, knot) =>
        values.slice(4 * knot, 4 * knot + 4),
      ),
      presses: presses.map(
        (press) => press && [point(press[0]), point(press[1])],
      ),
    };
  }

  if (group.phases.some(({ contacts }) =>
    contacts.some(({ habit }) => habit),
  )) {
    const bounds: IMassLevel["bounds"] | null = boundMassPress(
      group,
      pieces,
      true,
      tolerance,
    );
    if (bounds) {
      const program: IMassLevelProgram = statePressRows(
        group,
        pieces,
        steps,
        bounds,
        size,
        tolerance,
      );
      const solution: IMassSolution = meetMassWishes(program);
      if (solution.type === "solved") return read(program, solution, bounds);
    }
  }
  const bounds: IMassLevel["bounds"] | null = boundMassPress(
    group,
    pieces,
    false,
    tolerance,
  );
  if (!bounds) return null;
  const program: IMassLevelProgram = statePressRows(
    group,
    pieces,
    steps,
    bounds,
    size,
    tolerance,
  );
  const solution: IMassSolution = solveMassWishes(program);
  return solution.type === "solved" ? read(program, solution, bounds) : null;
}
