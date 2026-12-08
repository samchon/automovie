/**
 * The normal component of the mismatch between a parent's and a child's
 * derivative leaving a shared ring, `N . (D_p - D_c)`: the change a G1 join
 * must give the child's derivative along the ring's normal. The event join
 * divides it by `N . m`, the in-plane normal's share of `N`, for the
 * smallest in-plane change that meets the parent's tangent plane. 3D only.
 */
export function humanSeamDefect(
  N: readonly number[],
  parent: readonly number[],
  child: readonly number[],
): number {
  return (
    N[0]! * (parent[0]! - child[0]!) +
    N[1]! * (parent[1]! - child[1]!) +
    N[2]! * (parent[2]! - child[2]!)
  );
}
