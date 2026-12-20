import { AutoMoviePhysicsSoftBody } from "@automovie/physics";
import type {
  IAutoMovieVector3,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

const validateSoftVector = AutoMoviePhysicsSoftBody.validateSoftVector;

/** Admit a non-zero finite direction vector. */
export function direction(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: IAutoMovieVector3,
): void {
  validateSoftVector(out, path, value);
  if (value.x * value.x + value.y * value.y + value.z * value.z === 0)
    out.push("type", path, `${label} must be a non-zero vector`, value);
}
