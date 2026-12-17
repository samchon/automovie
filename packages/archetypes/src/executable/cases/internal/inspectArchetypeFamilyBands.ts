import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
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
      for (const [form, create] of forms) {
        const bodies: string[] = [];
        for (const value of [band.minimum, band.maximum]) {
          const where: string = `${dimension} at ${value}${form === "" ? "" : ` (${form})`}`;
          const built: AutoMovieArchetype.IAdmission<AutoMovieArchetype> =
            create({ [dimension]: value }, 1);
          if (!built.success) {
            findings.push(
              `${where} is refused: ${explainArchetypeRefusal(built)}`,
            );
            continue;
          }
          bodies.push(measureArchetypeBody(built.value, family.consumers));
          findings.push(
            ...inspectArchetypeModel(built.value).map(
              (finding: string): string => `${where}: ${finding}`,
            ),
          );
        }
        if (bodies.length === 2 && bodies[0] !== bodies[1]) moves = true;
      }
      if (!moves && forms.length > 0 && findings.every(notRefusal))
        findings.push(
          `${dimension} from ${band.minimum} to ${band.maximum} changes no extent, mass, joint, site, part or consumer`,
        );
      return findings;
    },
  );
}

function notRefusal(finding: string): boolean {
  return !finding.includes(" is refused: ");
}
