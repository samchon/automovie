import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import type { DogCohort } from "./DogCohort";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A Husky's upright ears, as wide apart as its eyes and as thick as its forefoot
 * is round, each rooted inside the skull on the line from the poll.
 */
export function declareDogEars(
  cohort: DogCohort,
  headRadius: number,
): IQuadrupedFragment<never> {
  const { eyes, ear, foreCircumference } = DOG_BODY_MEASURES[cohort];
  const { CENTIMETRE } = AutoMovieArchetypeUnits;
  const radius: number = sumArchetypeTerms([
    CENTIMETRE / (2 * Math.PI),
    foreCircumference,
  ]);
  const height: number = sumArchetypeTerms([CENTIMETRE, ear]);
  const under: number = sumArchetypeTerms([-1, radius]);
  const ears = [
    ["leftEar", sumArchetypeTerms([0.5 * CENTIMETRE, eyes])],
    ["rightEar", sumArchetypeTerms([-0.5 * CENTIMETRE, eyes])],
  ] as const;
  return {
    parts: ears.map(([id]) => ({
      id,
      color: "#8a8c90",
      shape: { type: "cylinder", radius, height },
    })),
    connections: ears.map(([id, x]) => {
      // Both anchors lean alike, so the ear itself stands upright.
      const facing = { out: { x, y: headRadius, z: 0 } } as const;
      return {
        // The ear's root lies its radius inside the skull: a head's radius
        // from the point that far behind the poll on the same line.
        parent: {
          part: "head",
          axes: "model",
          cast: {
            from: { part: "head", align: { y: "min" } },
            toward: facing.out,
            stop: {
              distance: headRadius,
              from: {
                part: "head",
                align: { y: "min" },
                axes: "model",
                facing,
                reach: { y: under },
              },
            },
          },
          facing,
        },
        child: { part: id, align: { y: "min" }, facing },
      };
    }),
  };
}
