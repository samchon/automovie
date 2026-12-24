/**
 * Read an option of `automovie doctor` that holds one number.
 *
 * @param minimum "positive" refuses zero.
 * @throws When the text is no plain decimal number in the range.
 */
export function readDoctorNumber(
  name: string,
  text: string,
  minimum: "positive" | "zero",
): number {
  const value: number = Number(text);
  if (
    !/^\d+(?:\.\d+)?$/u.test(text) ||
    value === Infinity ||
    (minimum === "positive" && value === 0)
  )
    throw new Error(
      `doctor --${name} "${text}" must be a number ${minimum === "positive" ? "above" : "of at least"} 0, written like 12 or 12.25.`,
    );
  return value;
}
