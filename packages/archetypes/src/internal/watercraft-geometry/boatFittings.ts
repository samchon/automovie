import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import type { IBoatForm } from "./IBoatForm";

/** Select only measurements for installed fittings. A sculling thwart still uses the lock's height and station. */
export function boatFittings<T>(
  source: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, T>>>,
  rowing: IBoatForm["rowing"],
  fitted: boolean,
): Partial<Record<AutoMovieArchetypeBoat.Dimension, T>> {
  const active = { ...source };
  if (fitted) return active;
  for (const name of [
    "bladeLength", "bladeWidth", "lockStep", "loom", "lockBar", "lockShank", "gripDiameter",
    "gripLength", "bladeThickness", "bladeClear", "oarSweep", "oarInboard", "oarLength",
  ] as const) delete active[name];
  if (rowing !== "sculls") {
    delete active.lock;
    delete active.lockAft;
  }
  return active;
}
