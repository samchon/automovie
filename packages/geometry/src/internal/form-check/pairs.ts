import type {
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieModelContact,
} from "@automovie/interface";

import type { IPlacedContactPart } from "../model-contacts/IPlacedContactPart";
import { contactIndices } from "../model-contacts/contactIndices";
import { measureContactPair } from "../model-contacts/measureContactPair";
import { surveyed } from "../model-contacts/surveyed";
import type { IFormPart } from "./IFormPart";

/*
 * The findings of the expected pairs against the form's contact report.
 */
export function pairs(
  parts: readonly IFormPart[],
  expected: readonly IAutoMovieFormExpectation.IPair[],
  contact: number,
): IAutoMovieFormCheck.IFinding[] {
  if (contact < 0)
    throw new Error(
      "Model contacts need a nonnegative contact distance in metres.",
    );
  const wanted: Set<string> = new Set();
  for (const { part, other } of expected) {
    wanted.add(part);
    wanted.add(other);
  }
  const ordinal: Map<string, number> = new Map();
  const subjects: IPlacedContactPart[] = [];
  for (const { id, mesh } of parts) {
    const label: string = `model contact part "${id}"`;
    // The first occurrence is the first match in the full ordered report.
    if (wanted.delete(id)) {
      ordinal.set(id, subjects.length);
      subjects.push(surveyed(id, label, mesh));
    } else contactIndices(mesh, label);
  }
  const report: Map<number, Map<number, IAutoMovieModelContact>> = new Map();
  const findings: IAutoMovieFormCheck.IFinding[] = [];
  for (const pair of expected) {
    const a: number = ordinal.get(pair.part)!;
    const b: number = ordinal.get(pair.other)!;
    const first: number = Math.min(a, b);
    const second: number = Math.max(a, b);
    let row: Map<number, IAutoMovieModelContact> | undefined = report.get(
      first,
    );
    if (row === undefined) {
      row = new Map();
      report.set(first, row);
    }
    let measured: IAutoMovieModelContact | undefined = row.get(second);
    if (measured === undefined) {
      measured =
        measureContactPair(subjects[first]!, subjects[second]!, contact);
      row.set(second, measured);
    }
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
