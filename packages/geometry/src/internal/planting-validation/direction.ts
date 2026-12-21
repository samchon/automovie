import type {
  IAutoMovieVector3,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/** Admit a non-zero direction vector. */
export function direction(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: IAutoMovieVector3,
): void {
  if (value.x * value.x + value.y * value.y + value.z * value.z === 0)
    out.push("type", path, `${label} must be a non-zero vector`, value);
}
