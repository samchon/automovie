import {
  AutoMovieGeometryEnvironment,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieError,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { renderPath } from "../../diagnostics/renderPath";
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
  space?: IAutoMoviePartSpace,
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
  let locate: ReturnType<typeof AutoMovieGeometryEnvironment.preparePlacementIterations> | undefined;
  for (const { path, layout } of layouts) {
    const key: string = JSON.stringify(path);
    if (!holders.has(key)) continue;
    const compiled = environment.compile(layout);
    const world = compiled.value && environment.collisionWorld(compiled.value);
    fixed.set(key, world?.value?.anchored ?? []);
    if (compiled.success && !compiled.warnings?.length && world?.success && !world.warnings?.length) continue;
    // A wall is compiled as its own environment. Restore the owning occurrence
    // before the scene merges findings from the different openings.
    const source: (string | number)[] = [];
    const iterations = space
      ? (locate ??= AutoMovieGeometryEnvironment.preparePlacementIterations(space))(path, source)
      : [];
    const sources: IAutoMovieCompilerLocation[] = [];
    let owner: unknown = space;
    if (space?.location) sources.push(space.location);
    for (const step of source) {
      if (!owner || typeof owner !== "object" || !Object.hasOwn(owner, step)) break;
      owner = (owner as Record<string | number, unknown>)[step];
      if (typeof step === "number" || step === "space") {
        const location = (owner as { location?: IAutoMovieCompilerLocation } | undefined)?.location;
        if (location) sources.push(location);
      }
    }
    const scoped = (finding: IAutoMovieCompilerFinding): IAutoMovieCompilerFinding => {
      const segments = ["space", ...path, "layout", ...finding.segments];
      return {
        ...finding, segments, path: renderPath(segments),
        sources: [...sources, ...finding.sources],
        iterations: [...iterations, ...finding.iterations],
        ...(finding.causes && { causes: finding.causes.map(scoped) }),
      };
    };
    for (const one of [compiled, ...(world === null ? [] : [world])]) {
      if (!one.success) errors.push(...one.errors.map(scoped));
      if (one.warnings) warnings.push(...one.warnings.map(scoped));
    }
  }
  return { fixed, errors, warnings };
}
