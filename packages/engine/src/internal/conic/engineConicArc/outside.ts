/*
 * The refusal of a phase outside the one quarter an arc spans.
 */
export function outside(phi: number): Error {
  return new Error(
    `Conic arc phase ${phi} lies outside its quarter [0, pi/2]`,
  );
}
