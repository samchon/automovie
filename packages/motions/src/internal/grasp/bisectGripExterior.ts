/**
 * Bisect a contact for 24 halvings and keep the endpoint outside the solid.
 */
export function bisectGripExterior(
  sunk: (opening: number) => boolean,
  inside: number,
  outside: number,
): number {
  for (let i: number = 0; i < 24; ++i) {
    const middle: number = (inside + outside) / 2;
    if (sunk(middle)) inside = middle;
    else outside = middle;
  }
  return outside;
}
