import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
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
  const radius: number = (foreCircumference / (2 * Math.PI)) * CENTIMETRE;
  const ears = [
    ["leftEar", (eyes / 2) * CENTIMETRE],
    ["rightEar", (-eyes / 2) * CENTIMETRE],
  ] as const;
  return {
    parts: ears.map(([id]) => ({
      id,
      color: "#8a8c90",
      shape: { type: "cylinder", radius, height: ear * CENTIMETRE },
    })),
    connections: ears.map(([id, x]) => {
      // Both anchors lean alike, so the ear itself stands upright.
      const facing = { out: { x, y: headRadius, z: 0 } } as const;
      return {
        parent: {
          part: "head",
          align: { y: "min" },
          axes: "model",
          facing,
          reach: { y: headRadius - radius },
        },
        child: { part: id, align: { y: "min" }, facing },
      };
    }),
  };
}
