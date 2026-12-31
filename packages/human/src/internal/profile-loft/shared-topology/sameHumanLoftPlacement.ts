/**
 * Match a decoded wall to the same operand of the ordered skin assembly.
 *
 * A repeated cutter keeps its private key beside its anatomical name.
 * A single occurrence needs only the name.
 */
export function sameHumanLoftPlacement(
  a: { readonly part: string; readonly placement?: string },
  b: typeof a,
): boolean {
  return a.part === b.part && a.placement === b.placement;
}
