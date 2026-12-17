export function validateSegmentLength(
  label: "upper" | "lower",
  value: number,
): void {
  if (value <= 0)
    throw new Error(
      `two-bone IK ${label} length must be > 0, but was ${value}`,
    );
}
