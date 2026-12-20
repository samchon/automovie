import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";

/*
 * A straight global mesh edge cannot represent two different periodic
 * homotopies.
 */
export function triangulateSolidBoundaryIdentity(
  a: ITriangulateSolidBoundaryCorner,
  b: ITriangulateSolidBoundaryCorner,
): [string, number] {
  return a.id === b.id
    ? [`${a.id}/${b.id}`, Math.abs(b.lift - a.lift)]
    : a.id < b.id
      ? [`${a.id}/${b.id}`, b.lift - a.lift]
      : [`${b.id}/${a.id}`, a.lift - b.lift];
}
