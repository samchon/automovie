/** Keep an omitted factor with the renderer's default. */
export function readSupersample(
  value: string | undefined,
): { supersample?: 1 | 2 } {
  if (value === undefined) return {};
  if (value !== "1" && value !== "2")
    throw new Error("--supersample needs 1 or 2 samples per side");
  return { supersample: value === "1" ? 1 : 2 };
}
