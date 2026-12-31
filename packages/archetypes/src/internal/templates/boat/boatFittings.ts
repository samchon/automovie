import type { BoatDimension } from "./BoatDimension";
import type { IBoatForm } from "./IBoatForm";

/** Keep only measurements for installed fittings. A sculling thwart still uses lock height/station. */
export function boatFittings<T>(
  source: Readonly<Partial<Record<BoatDimension, T>>>,
  rowing: IBoatForm["rowing"],
  fitted: boolean,
): Partial<Record<BoatDimension, T>> {
  const active = { ...source };
  if (fitted) return active;
  for (const name of [
    "bladeLength", "bladeWidth", "lockStep", "loom", "lockBar", "lockShank",
    "gripDiameter", "gripLength", "bladeThickness", "bladeClear", "oarSweep",
    "oarInboard", "oarLength",
  ] as const) {
    delete active[name];
  }
  if (rowing !== "sculls") {
    delete active.lock;
    delete active.lockAft;
  }
  return active;
}
