import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Measured sections in order of first reference, including all alternatives of a choice. */
export function collectSectionNames(
  figures: IAutoMovieGarmentDeclaration["figures"],
): ReadonlySet<string> {
  const names = new Set<string>();
  const seen = new Set<IAutoMovieGarmentDeclaration.Formula>();
  for (const { value } of figures ?? []) visit(value);
  return names;

  function visit(term: IAutoMovieGarmentDeclaration.Formula): void {
    if (typeof term !== "object" || seen.has(term)) return;
    seen.add(term);
    if (term.type === "section" || term.type === "section-height")
      names.add(term.section);
    else if (term.type === "tan") visit(term.degrees);
    else if (term.type === "quotient") {
      visit(term.numerator);
      visit(term.denominator);
    } else if (term.type === "leastBy") {
      for (const { by, value } of term.values) {
        visit(by);
        visit(value);
      }
    } else for (const child of term.values) visit(child);
  }
}
