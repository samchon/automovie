/** The share of the time at which a way eased by `smoothstep` has come to a share of its length. */
export function whenEased(share: number): number {
  return 0.5 - Math.sin(Math.asin(1 - 2 * share) / 3);
}
