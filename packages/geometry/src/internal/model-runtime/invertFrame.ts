import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { of } from "../rigid-transforms/transform/of";

export function invertFrame(frame: IAutoMovieTransform): IAutoMovieTransform {
  const result: IAutoMovieRigidTransform = inverse({
    position: frame.translation,
    rotation: frame.rotation,
  });
  return of(result.position, result.rotation);
}
