import type { ImpactCoefficient } from "./ImpactCoefficient";

export function assertImpactCoefficient(
  label: "a" | "b",
  name: ImpactCoefficient,
  value: number,
): void {
  if (value < 0 || value > 1)
    throw new RangeError(
      `impact body ${label} ${name} must be within [0, 1], but was ${value}`,
    );
}
