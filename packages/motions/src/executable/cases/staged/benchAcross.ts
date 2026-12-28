import { AutoMovieArchetypeBench } from "@automovie/archetypes";

import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionExercise } from "../../../templates/activity/exercise/AutoMovieMotionExercise";
import { partModel } from "./partModel";

/** The bench `bench` across the way of the person `a`, so many metres ahead, as a further body and as the thing of an exercise. */
export function benchAcross(ahead: number, height: number = 0.43): { readonly beside: () => readonly IPlacedModel[]; readonly on: AutoMovieMotionExercise.IOn } {
  return {
    beside: () => [placeModel({
      declaration: partModel("bench", AutoMovieArchetypeBench.part({ length: 1.25, height, massKg: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 })), at: { x: 0, y: 0, z: ahead }, facing: 90, fixed: true,
    })],
    // The person faces across the bench.
    on: { site: shifted(onPart("bench", "top"), undefined, turnedBy("y", -90)) },
  };
}
