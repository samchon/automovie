import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { createGarmentError } from "./createGarmentError";

/**
 * Keep only the points, runs, darts, fitting runs, seam spans and limits whose
 * conditions hold at the computed figures.
 *
 * FreeSewing 8a8de5a271 (MIT), `designs/penelope/src/shape.mjs`, draws a dart
 * and the waist parts around it only while its computed values allow one
 * (`if (nrOfDarts > 0)`, `if (curve1)`, `if (curve2)`), and otherwise keeps the
 * waist whole. The compiler makes that choice here from the stated condition,
 * so that a family only states both forms.
 *
 * @returns The declaration as it is drawn. A condition on a name that is no
 *   figure is refused.
 */
export function selectGarmentDeclaration(
  declaration: IAutoMovieGarmentDeclaration,
  figures: Readonly<Record<string, number>>,
  errors: IAutoMovieArchetypeError[],
): IAutoMovieGarmentDeclaration {
  type Conditional = { readonly when?: IAutoMovieGarmentDeclaration.IPresence };
  const holds = (axis: string) => ({ when }: Conditional): boolean => {
    if (when === undefined) return true;
    if (!Object.hasOwn(figures, when.figure)) {
      errors.push(createGarmentError(declaration, axis, when, `"${when.figure}" is no figure`));
      return false;
    }
    return (figures[when.figure]! > 0) === when.positive;
  };
  const names = (axis: string, runs: readonly IAutoMovieGarmentDeclaration.IRunName[]) =>
    runs.filter(holds(axis));
  // A seam sews the spans that hold; one left with neither side is not sewn.
  const seams = declaration.seams.flatMap((seam) => {
    const axis: string = `seams[${seam.id}]`;
    const [a, b] = [seam.a, seam.b].map((side) =>
      side.filter(holds(axis)).map(({ panel, edge, from, to }) => ({ panel, edge, from, to })));
    if (!a!.length && !b!.length) return [];
    if (!a!.length || !b!.length)
      errors.push(createGarmentError(declaration, axis, seam, "a sewn seam keeps spans on both sides"));
    return [{ ...seam, a: a!, b: b! }];
  });
  return {
    ...declaration,
    seams,
    pieces: declaration.pieces.map((piece) => {
      const axis: string = `pieces[${piece.id}]`;
      return {
        ...piece,
        ...(piece.points ? { points: piece.points.filter(holds(`${axis}.points`)) } : {}),
        runs: piece.runs.filter(holds(`${axis}.runs`)),
        ...(piece.darts ? { darts: piece.darts.filter(holds(`${axis}.darts`)) } : {}),
      };
    }),
    ...(declaration.solve
      ? {
          solve: declaration.solve.map((step, i) => ({
            ...step,
            lengths: step.lengths.map(({ runs, equals }) => ({
              runs: names(`solve[${i}]`, runs),
              equals: typeof equals === "object"
                ? { ...equals, runs: names(`solve[${i}]`, equals.runs) }
                : equals,
            })),
          })),
        }
      : {}),
    ...(declaration.limits ? { limits: declaration.limits.filter(holds("limits")) } : {}),
  };
}
