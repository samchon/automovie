import type { IAutoMovieStagingResult } from "@automovie/interface";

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
import { rankMassWishes } from "./rankMassWishes";
import { refuseMassBreach } from "./refuseMassBreach";
import { restMassLevel } from "./restMassLevel";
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
 * the weakest rank first. Where the contacts cannot even bear what is not wished but
 * asked, the refusal tells by how much.
 */
export function solveMassLevel(
  group: ILevelGroup,
  heights: readonly IMassSpan[],
  size: IMassSize,
  tolerance: number,
): IAutoMovieStagingResult<IMassLevel> {
  const rest: IMassLevel | undefined = restMassLevel(group, heights.map((span) => stateMassPiece(group, span)), tolerance);
  if (rest) return { success: true, value: rest };
  const spans: IAutoMovieStagingResult<readonly IMassSpan[]> = splitMassSpans(group, heights, tolerance);
  if (!spans.success) return spans;
  const pieces: readonly IMassPiece[] = spans.value.map((span) => stateMassPiece(group, span));
  const steps: readonly ((at: number) => IMassStep)[] = pieces.map((piece) => stepMassPiece(piece, PART * tolerance));

  function read({ presses }: IMassLevelProgram, { values }: IMassSolution, bounds: IMassLevel["bounds"]): IAutoMovieStagingResult<IMassLevel> {
    const point = (unknown: number): readonly [number, number] => [values[unknown]!, values[unknown + 1]!];
    return { success: true, value: {
      pieces, steps, bounds,
      states: Array.from({ length: pieces.length + 1 }, (_, knot) => values.slice(4 * knot, 4 * knot + 4)),
      presses: presses.map((press) => press && [point(press[0]), point(press[1])]),
    } };
  }

  if (group.phases.some(({ contacts }) => contacts.some(({ habit }) => habit))) {
    const bounds: IAutoMovieStagingResult<IMassLevel["bounds"]> = boundMassPress(group, pieces, true, tolerance);
    if (bounds.success) {
      const program: IMassLevelProgram = statePressRows(group, pieces, steps, bounds.value, size, tolerance);
      const solution: IMassSolution = meetMassWishes(program);
      if (solution.type === "solved") return read(program, solution, bounds.value);
    }
  }
  const bounds: IAutoMovieStagingResult<IMassLevel["bounds"]> = boundMassPress(group, pieces, false, tolerance);
  if (!bounds.success) return bounds;
  const program: IMassLevelProgram = statePressRows(group, pieces, steps, bounds.value, size, tolerance);
  let solution: IMassSolution = meetMassWishes(program);
  if (solution.type !== "solved" && program.wishes.length) solution = rankMassWishes(program);
  return solution.type === "solved" ? read(program, solution, bounds.value) : refuseMassBreach(group, spans.value, program, ["region", "end"]);
}
