import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import type { DogCohort } from "./DogCohort";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * A Husky's upright ears, as wide apart as its eyes and as thick as its forefoot
 * is round, each rooted inside the skull on the line from the poll.
 */
export function declareDogEars(
  cohort: DogCohort,
  headRadius: number,
): IQuadrupedFragment<never> {
  const { eyes, ear } = DOG_BODY_MEASURES[cohort];
  const { CENTIMETRE } = AutoMovieArchetypeUnits;
  const radius = quantity("boneRadius");
  const height: number = CENTIMETRE * ear;
  const under = scaled(-1, radius);
  const ears = [
    ["leftEar", 0.5 * CENTIMETRE * eyes],
    ["rightEar", -0.5 * CENTIMETRE * eyes],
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
