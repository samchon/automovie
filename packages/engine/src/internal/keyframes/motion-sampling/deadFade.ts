/** Holden's smoothstep cross-fade on the open transition interval. */
export function deadFade(u: number): number {
  return u * u * (3 - 2 * u);
}
