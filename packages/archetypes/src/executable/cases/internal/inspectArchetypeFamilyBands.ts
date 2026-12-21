import { archetypeFamilyCompiler as compiler } from "./archetypeFamilyCompiler";
import type { IAutoMovieModelBand } from "@automovie/interface";

import type { IArchetypeFamily } from "./IArchetypeFamily";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";
import { inspectArchetypeModel } from "./inspectArchetypeModel";
import { measureArchetypeBody } from "./measureArchetypeBody";

/**
 * A family builds a sound model with each dimension fixed at the smallest and
 * at the largest value of its band, in its default form and in each of its
 * `alternatives`, and the two bodies differ in what they measure: a dimension
 * that moves no extent and no mass in any form is not honoured.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyBands(
  family: IArchetypeFamily,
): string[] {
  const forms: readonly [string, IArchetypeFamily["create"]][] = [
    ["", family.create],
    ...Object.entries(family.alternatives ?? {}),
  ];
  return Object.entries(family.BANDS).flatMap(
    ([dimension, band]: [string, IAutoMovieModelBand]): string[] => {
      if (!(band.minimum < band.maximum)) return [];
      const findings: string[] = [];
      let moves: boolean = false;
      let fixed: boolean = false;
      for (const [form, create] of forms) {
        const bodies: string[] = [];
        for (const value of [band.minimum, band.maximum]) {
          if (form !== "" && family.excludes?.(form, dimension, value)) {
            fixed = true;
            continue;
          }
          const where: string = `${dimension} at ${value}${form === "" ? "" : ` (${form})`}`;
          const built = compiler.model.compile(create({ [dimension]: value }, 1));
          if (!built.success) {
            // A read model fixes some dimensions: the family refuses a value
            // for one with the model's own figure as the reason, and that
            // refusal is its promise, not a finding. The dimension is checked
            // in each form whose model leaves it free.
            if (fixedByModel(built, dimension)) {
              fixed = true;
              continue;
            }
            findings.push(
              `${where} is refused: ${explainArchetypeRefusal(built)}`,
            );
            continue;
          }
          bodies.push(measureArchetypeBody(compiler, built.value, family.consumers));
          findings.push(
            ...inspectArchetypeModel(compiler, built.value).map(
              (finding: string): string => `${where}: ${finding}`,
            ),
          );
        }
        if (bodies.length === 2 && bodies[0] !== bodies[1]) moves = true;
      }
      if (family.records?.includes(dimension)) {
        if (moves)
          findings.push(`${dimension} is a record but changes the body`);
      } else if (
        !moves &&
        !fixed &&
        forms.length > 0 &&
        findings.every(notRefusal)
      )
        findings.push(
          `${dimension} from ${band.minimum} to ${band.maximum} changes no extent, mass, joint, site, part or consumer`,
        );
      return findings;
    },
  );
}

/** Whether every draw refusal states that a read model fixes `dimension`. */
function fixedByModel(
  refused: {
    readonly errors: readonly {
      readonly producer?: string;
      readonly segments?: readonly (string | number)[];
      readonly reason: string;
    }[];
  },
  dimension: string,
): boolean {
  const drawErrors = refused.errors.filter(
    (error) => error.producer === "model.draw",
  );
  if (drawErrors.length === 0) return false;
  return drawErrors.every((error) => {
    if (error.reason === "A selected option fixes this measurement.") return true;
    if (error.segments?.at(-2) === "fixed" && error.segments.at(-1) === dimension) {
      const clauses: string[] = error.reason
        .split(". ")
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
      return (
        clauses.length > 0 &&
        clauses.every((clause) => clause.endsWith(`: derived ${dimension}`))
      );
    }
    return false;
  });
}

function notRefusal(finding: string): boolean {
  return !finding.includes(" is refused: ");
}
