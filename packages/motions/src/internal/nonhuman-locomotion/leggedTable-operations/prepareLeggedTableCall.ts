import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTableGait } from "./readLeggedTableGait";
import { readLeggedTablePoint } from "./readLeggedTablePoint";

/**
 * The ordered gait a speed calls for from the gait in force: up past a change
 * point by the table's hysteresis (inclusive for a stated speed, strict for
 * the other rules), down below it by as much, so a speed hovering at a
 * boundary keeps its gait.
 */
export function prepareLeggedTableCall<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
): (speed: number, from: number) => number {
  const order: readonly Gait[] = reading.table.order;
  const gap: number = reading.table.hysteresis * reading.scale;
  // Each change point and whether its boundary is inclusive, from the gait
  // at that place of the order to the one above it.
  const changes: { point: number; inclusive: boolean }[] = order
    .slice(1)
    .map((higher: Gait, k: number): { point: number; inclusive: boolean } => ({
      point: readLeggedTablePoint(reading, order[k]!, higher),
      inclusive: readLeggedTableGait(reading, higher).change!.type === "speed",
    }));
  // The gait in force and the one called for are places of the order.
  return (speed: number, from: number): number => {
    let k: number = Math.max(0, from);
    while (k < order.length - 1) {
      const boundary: number = changes[k]!.point + gap;
      if (changes[k]!.inclusive ? speed < boundary : speed <= boundary) break;
      k++;
    }
    while (k > 0 && speed < changes[k - 1]!.point - gap) k--;
    return k;
  };
}
