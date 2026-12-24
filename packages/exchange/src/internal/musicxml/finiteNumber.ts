/** The number that a text writes, or null for a blank text, another one or infinity. */
export function finiteNumber(text: string): number | null {
  const value: number = text.trim() === "" ? Infinity : Number(text);
  return Math.abs(value) < Infinity ? value : null;
}
