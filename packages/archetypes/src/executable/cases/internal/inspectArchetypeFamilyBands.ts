import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";
import { inspectArchetypeModel } from "./inspectArchetypeModel";
import { measureArchetypeBody } from "./measureArchetypeBody";

/**
 * A family builds a sound model with each dimension fixed at the smallest and
 * at the largest value of its band, and the two bodies differ in what they
 * measure: a dimension that moves no extent and no mass is not honoured.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyBands(
  family: IArchetypeFamily,
): string[] {
  return Object.entries(family.BANDS).flatMap(
    ([dimension, band]: [string, IAutoMovieModelBand]): string[] => {
      if (!(band.minimum < band.maximum)) return [];
      const bodies: string[] = [];
      const findings: string[] = [];
      for (const value of [band.minimum, band.maximum]) {
        const where: string = `${dimension} at ${value}`;
        const built: AutoMovieArchetype.IAdmission<AutoMovieArchetype> =
          family.create({ [dimension]: value }, 1);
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
      if (bodies.length === 2 && bodies[0] === bodies[1])
        findings.push(
          `${dimension} from ${band.minimum} to ${band.maximum} changes no extent, mass, joint, site, part or consumer`,
        );
      return findings;
    },
  );
}
