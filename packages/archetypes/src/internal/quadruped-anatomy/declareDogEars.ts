import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import type { DogCohort } from "./DogCohort";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A Husky's upright ears, as wide apart as its eyes and as thick as its forefoot
 * is round, each rooted its own radius inside the skull on the line from the poll.
 *
 * @param scale The dog's height over its cohort's own.
 * @param color The coat's colour.
 */
export function declareDogEars(
  cohort: DogCohort,
  scale: IAutoMovieModelDeclaration.IExpression<string>,
  color: string,
): IQuadrupedFragment<never> {
  const { eyes, ear } = DOG_BODY_MEASURES[cohort];
  const radius = quantity("foreRadius");
  const headRadius = quantity("headRadius");
  const height = MEASURE.times(ear, scale);
  const beside = MEASURE.times(0.5, MEASURE.times(eyes, scale));
  const ears = [
    ["leftEar", beside],
    ["rightEar", MEASURE.times(-1, beside)],
  ] as const;
  return {
    parts: ears.map(([id]) => ({
      id,
      color,
      shape: { type: "cylinder", radius, height },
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
          reach: { y: difference(headRadius, radius) },
        },
        child: { part: id, align: { y: "min" }, facing },
      };
    }),
  };
}
