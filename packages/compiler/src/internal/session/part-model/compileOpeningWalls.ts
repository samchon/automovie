import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieError,
} from "@automovie/interface";

import type { IView } from "../IView";

/**
 * Compile the wall environments that hold openings in a space and collect their findings.
 *
 * Runs during scene staging so layout errors and warnings always report up front, while
 * opening solid conversion and bounds filtering defer until clearance is first asked.
 */
export function compileOpeningWalls(
  { environment }: Pick<IView, "environment">,
  openings: readonly IAutoMovieGeometryPartSpaceCompiled.IOpening[],
  layouts: readonly IAutoMovieGeometryPartSpaceCompiled.ILayout[],
): {
  readonly fixed: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>;
  readonly errors: readonly IAutoMovieError[];
  readonly warnings: readonly IAutoMovieError[];
} {
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const fixed: Map<string, readonly IAutoMovieEnvironmentCollisionShape[]> = new Map();
  if (!openings.length || !layouts.length) return { fixed, errors, warnings };
  const holders: ReadonlySet<string> = new Set(
    openings.map(({ spacePath }) => JSON.stringify(spacePath)),
  );
  for (const { path, layout } of layouts) {
    const key: string = JSON.stringify(path);
    if (!holders.has(key)) continue;
    const compiled = environment.compile(layout);
    const world = compiled.value && environment.collisionWorld(compiled.value);
    for (const one of [compiled, ...(world === null ? [] : [world])]) {
      if (!one.success) errors.push(...one.errors);
      if (one.warnings) warnings.push(...one.warnings);
    }
    fixed.set(key, world?.value?.anchored ?? []);
  }
  return { fixed, errors, warnings };
}
