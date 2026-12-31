import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Measured sections in order of first reference, including all alternatives of a choice. */
export function collectSectionNames(
  figures: IAutoMovieGarmentDeclaration["figures"],
  joints?: Set<string>,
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
    else if (term.type === "wearerJoint") joints?.add(term.joint);
    else if (term.type === "wearerDistance" || term.type === "wearerAngle") {
      joints?.add(term.from);
      joints?.add(term.to);
    } else if ("degrees" in term) visit(term.degrees);
    else if ("of" in term) visit(term.of);
    else if ("left" in term) {
      visit(term.left);
      visit(term.right);
    } else if (term.type === "quotient") {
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
