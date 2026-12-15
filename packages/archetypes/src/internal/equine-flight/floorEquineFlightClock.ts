import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { IEquineFlightClockAim } from "./IEquineFlightClockAim";

/**
 * A goal's support plane: its own, else the model floor under it.
 */
export function floorEquineFlightClock(
  end: IEquineFlightClockAim,
): AutoMovieArchetypeQuadrupedFooting.ISurface {
  return (
    end.surface ?? {
      point: { x: end.x ?? 0, y: 0, z: end.z },
      normal: { x: 0, y: 1, z: 0 },
    }
  );
}
