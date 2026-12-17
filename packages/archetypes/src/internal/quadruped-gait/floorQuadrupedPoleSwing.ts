import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { IEquineFlightClockAim } from "../equine-flight/IEquineFlightClockAim";

/**
 * The ground's model height beneath a goal's footprint: its support plane's
 * there, the nominal floor when absent.
 */
export function floorQuadrupedPoleSwing(
  goal: IEquineFlightClockAim,
  x: number,
): number {
  if (goal.surface === undefined) return 0;
  const { normal, point }: AutoMovieArchetypeQuadrupedFooting.ISurface =
    goal.surface;
  return (
    point.y -
    (normal.x * (x - point.x) + normal.z * (goal.z - point.z)) / normal.y
  );
}
