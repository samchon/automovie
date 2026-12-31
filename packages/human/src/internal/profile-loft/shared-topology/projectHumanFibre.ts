import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftField } from "./IHumanLoftField";
import { projectHumanSection } from "./projectHumanSection";

type Section = ReturnType<typeof projectHumanSection>;

/**
 * Use one occurrence only where Geometry excludes all competing walls
 * and rounds across the entire search. Keep openings and continuations
 * on the complete ordered line. The local field cannot escape the ball.
 */
export function projectHumanFibre(
  field: IHumanLoftField,
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  reach: number,
  tolerance: number,
  owner: string | undefined,
  isolated: ReturnType<typeof projectHumanFibre.isolate> =
    projectHumanFibre.isolate(field, origin, axis, reach, tolerance, owner),
): {
  readonly field: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>;
  readonly section: Section | undefined;
} {
  if (isolated) {
    const section = isolated.project(origin, axis);
    if (!section.ambiguous) {
      let found: boolean = false;
      for (const wall of section.boundaries) {
        if (Math.abs(wall.t) > reach) continue;
        if (found || !wall.exit || wall.cut || wall.part !== owner) {
          found = false;
          break;
        }
        found = true;
      }
      if (found) return { field: isolated, section };
    }
  }
  return { field, section: field.project && projectHumanSection(field.project, origin, axis, reach, tolerance) };
}

export namespace projectHumanFibre {
  /** A measured site can use the ball before it needs the ordered line. */
  export function isolate(
    field: IHumanLoftField,
    origin: AutoMovieVector3Tuple,
    axis: AutoMovieVector3Tuple,
    reach: number,
    tolerance: number,
    owner: string | undefined,
  ) {
    if (owner === undefined || !(reach > 0) || !(axis[0] || axis[1] || axis[2])) return null;
    return field.clear?.(origin, reach + tolerance, owner) ?? null;
  }
}
