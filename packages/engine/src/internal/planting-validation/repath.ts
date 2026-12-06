import type {
  IAutoMovieValidation,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/** Re-path one nested validation onto the address the binding knows it by. */
export function repath(
  out: IAutoMovieViolationCollector,
  path: string,
  validation: IAutoMovieValidation,
): void {
  if (validation.success === true) return;
  for (const item of validation.violations)
    out.items.push({ ...item, path: item.path.replace("$input", path) });
}
