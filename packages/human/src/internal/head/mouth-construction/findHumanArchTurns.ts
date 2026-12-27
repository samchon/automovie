import type { IAutoMovieHumanToothPlacement } from "@automovie/interface";

/**
 * Where a row of teeth turns back from the front of the mouth and where its molars
 * begin, as places in the row.
 *
 * The corner is the last incisor or canine. A row without front teeth turns at its
 * first tooth, and one without molars ends with its last.
 */
export function findHumanArchTurns(
  row: readonly IAutoMovieHumanToothPlacement[],
): { corner: number; molar: number } {
  const molar: number = row.findIndex(({ crown }) => crown.kind === "molar");
  const front: number = row.filter(
    ({ crown }) => crown.kind === "incisor" || crown.kind === "canine",
  ).length;
  return {
    corner: Math.max(0, front - 1),
    molar: molar < 0 ? row.length - 1 : molar,
  };
}
