import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import { NEAREST_SWIVEL_APART } from "./NEAREST_SWIVEL_APART";

type IDistalTwistSwivelRange = AutoMovieGeometryKinematicsOperations.IDistalTwistSwivelRange;
const positiveModulo = AutoMovieGeometryMath.positiveModulo;
const shortestDegrees = AutoMovieGeometryMath.shortestDegrees;
const prepareNearestOutsideArcs = AutoMovieGeometrySwivelArcsOperations.prepareNearestOutsideArcs;

export function prepareDistalEndSwivelNearest(
  arcs: readonly IAutoMovieSwivelArcs.IArc[] | "all",
  range: IDistalTwistSwivelRange | null,
): (desired: number) => number | null {
  const outside: (desired: number) => number | null =
    prepareNearestOutsideArcs(arcs);
  if (arcs === "all" || range === null) return outside;
  // Hoisted function declarations do not see the narrowing above.
  const refusals: readonly IAutoMovieSwivelArcs.IArc[] = arcs;
  const twist: IDistalTwistSwivelRange = range;
  const candidates: number[] = [];
  for (const arc of arcs) candidates.push(arc.from, arc.to);
  for (const at of range.breaks)
    candidates.push(at - NEAREST_SWIVEL_APART, at + NEAREST_SWIVEL_APART);

  // Strictly inside a refused arc; an arc's own end is the box's bound, kept
  // inside the box by the caller's margin.
  function refused(swivel: number): boolean {
    const at: number = positiveModulo(swivel, 360);
    return refusals.some(
      (arc: IAutoMovieSwivelArcs.IArc): boolean =>
        arc.from < at && at < arc.to,
    );
  }
  function admitted(swivel: number): boolean {
    return !refused(swivel) && twist.admits(swivel);
  }
  return (desired: number): number | null => {
    const plain: number | null = outside(desired);
    if (plain === null) return plain;
    if (admitted(desired)) return desired;
    function apart(swivel: number): number {
      return Math.abs(shortestDegrees(swivel - desired));
    }
    let nearest: number | null = null;
    for (const swivel of candidates) {
      if (nearest !== null && apart(swivel) >= apart(nearest)) continue;
      if (admitted(swivel)) nearest = swivel;
    }
    return nearest ?? plain;
  };
}
