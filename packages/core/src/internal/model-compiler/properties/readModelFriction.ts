import type {
  AutoMovieModelMaterial,
  IAutoMovieModelFriction,
} from "@automovie/interface";

import { MODEL_FRICTION } from "./MODEL_FRICTION";

/** The measured friction of two materials in either order, or `null`. */
export function readModelFriction(
  a: AutoMovieModelMaterial,
  b: AutoMovieModelMaterial,
): IAutoMovieModelFriction | null {
  return MODEL_FRICTION[a < b ? `${a}/${b}` : `${b}/${a}`] ?? null;
}
