import type {
  IAutoMovieGarmentWearerAngle,
  IAutoMovieGarmentWearerDistance,
  IAutoMovieGarmentWearerJoint,
} from "@automovie/interface";

/** Keep one authored wearer landmark formula unchanged. */
export function declareLandmark<
  Value extends
    | IAutoMovieGarmentWearerJoint
    | IAutoMovieGarmentWearerDistance
    | IAutoMovieGarmentWearerAngle,
>(input: Value): Value {
  return input;
}
