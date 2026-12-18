import type {
  AutoMovieModelMaterial,
  IAutoMovieModelRestitution,
} from "@automovie/interface";

import { MODEL_RESTITUTION } from "./MODEL_RESTITUTION";

/** The measurement of exactly this pair at exactly this speed, or `null`. */
export function readModelRestitution(
  material: AutoMovieModelMaterial,
  against: AutoMovieModelMaterial,
  speed: number,
): IAutoMovieModelRestitution | null {
  return (
    MODEL_RESTITUTION.find(
      (row: IAutoMovieModelRestitution): boolean =>
        row.material === material &&
        row.against === against &&
        row.speed === speed,
    ) ?? null
  );
}
