import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** A run of a piece with the start of the next one, or `null` when absent. */
export function findGarmentRun(
  declaration: IAutoMovieGarmentDeclaration,
  piece: string,
  id: string,
): {
  run: IAutoMovieGarmentDeclaration.IRun;
  end: IAutoMovieGarmentDeclaration.IPoint;
} | null {
  const runs: readonly IAutoMovieGarmentDeclaration.IRun[] =
    declaration.pieces.find((one) => one.id === piece)?.runs ?? [];
  const index: number = runs.findIndex((one) => one.id === id);
  return index < 0
    ? null
    : { run: runs[index]!, end: runs[(index + 1) % runs.length]!.from };
}
