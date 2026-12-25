export function humanoidDigitBones(
  digit: `${"left" | "right"}${"Thumb" | "Index" | "Middle" | "Ring" | "Little"}`,
): [string, string, string] {
  const thumb: boolean = digit.endsWith("Thumb");
  return [
    digit + (thumb ? "Metacarpal" : "Proximal"),
    digit + (thumb ? "Proximal" : "Intermediate"),
    digit + "Distal",
  ];
}
