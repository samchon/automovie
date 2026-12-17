import { second } from "../engineLoftRelief/second";
import type { IPreparedReliefStationEntry } from "./IPreparedReliefStationEntry";

/** Prepare the station weights only when a phase can use them. */
export function fillReliefStationBasis(
  entry: IPreparedReliefStationEntry,
): void {
  if (entry.iu >= 0) return;
  const [iu, wu, du, eu] = second(entry.coordinate, entry.rows);
  entry.iu = iu;
  entry.wu = wu;
  entry.du = du;
  entry.eu = eu;
}
