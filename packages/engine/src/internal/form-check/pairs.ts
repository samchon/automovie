import type { IAutoMovieFormCheck, IAutoMovieFormExpectation, IAutoMovieModel, IAutoMovieModelContact } from "@automovie/interface";
import { measureModelContacts } from "../model-contacts/measureModelContacts";

/*
 * The findings of the expected pairs against the form's contact report.
 */
export function pairs(
  model: IAutoMovieModel,
  expected: readonly IAutoMovieFormExpectation.IPair[],
  contact: number,
): IAutoMovieFormCheck.IFinding[] {
  const report: IAutoMovieModelContact[] = measureModelContacts(
    model,
    {
      contact,
    },
  );
  const findings: IAutoMovieFormCheck.IFinding[] = [];
  for (const pair of expected) {
    // The report holds every unordered pair of distinct parts, and admission
    // has checked that the pair names two distinct parts of the model.
    const measured: IAutoMovieModelContact = report.find(
      (entry: IAutoMovieModelContact): boolean =>
        (entry.part === pair.part && entry.other === pair.other) ||
        (entry.part === pair.other && entry.other === pair.part),
    )!;
    if (
      measured.relation !== pair.relation ||
      (pair.gap !== undefined &&
        (measured.gap < pair.gap.min || measured.gap > pair.gap.max))
    )
      findings.push({
        field: "pairs",
        subject: "form",
        expected: pair,
        measured,
      });
  }
  return findings;
}
