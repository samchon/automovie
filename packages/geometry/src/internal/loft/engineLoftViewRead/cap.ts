
import { smootherstep } from "../../unit-step/smootherstep";
import type { CapReading } from "./CapReading";
import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";

/**
 * Read the greatest of disjoint quintic cap spans and its station derivatives.
 */
export function cap(
  caps: IAutoMovieLoftViewSource.ISource["caps"],
  station: number,
): CapReading {
  if (
    caps.some(
      (entry: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
        entry.span === null,
    )
  )
    return { jet: [1, 0, 0], complement: 0, active: true };
  for (const entry of caps) {
    const near: number = entry.near!;
    const span: number = entry.span!;
    if (
      station === near ||
      station < Math.min(entry.pole, near) ||
      station > Math.max(entry.pole, near)
    )
      continue;
    const x: number = Math.abs(station - entry.pole) / span;
    const far: number = Math.abs(near - station) / span;
    const q: number = smootherstep(x <= 0.5 ? x : far);
    const weight: number = x <= 0.5 ? 1 - q : q;
    const complement: number = x <= 0.5 ? q : 1 - q;
    const first: number = Math.sign(near - entry.pole) / span;
    return {
      jet: [
        weight,
        -30 * x * x * far * far * first,
        -60 * x * far * (1 - 2 * x) * first * first,
      ],
      complement,
      active: true,
    };
  }
  return { jet: [0, 0, 0], complement: 1, active: false };
}
