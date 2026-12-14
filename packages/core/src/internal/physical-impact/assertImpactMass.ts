export function assertImpactMass(label: "a" | "b", mass: number): void {
  if (mass <= 0)
    throw new RangeError(
      `impact body ${label} mass must be > 0, but was ${mass}`,
    );
}
