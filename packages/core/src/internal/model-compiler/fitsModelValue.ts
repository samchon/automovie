/** A dimension must be finite and satisfy each declared endpoint. */
export function fitsModelValue(
  value: number,
  range: {
    minimum?: number;
    maximum?: number;
    open?: "minimum" | "maximum" | "both";
    whole?: boolean;
  },
): boolean {
  const { minimum, maximum, open, whole } = range;
  return (
    Number.isFinite(value) &&
    (whole !== true || Number.isInteger(value)) &&
    (minimum === undefined ||
      (open === "minimum" || open === "both"
        ? value > minimum
        : value >= minimum)) &&
    (maximum === undefined ||
      (open === "maximum" || open === "both"
        ? value < maximum
        : value <= maximum))
  );
}
