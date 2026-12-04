export function defect(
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
