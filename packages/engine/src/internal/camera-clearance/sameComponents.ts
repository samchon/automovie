/**
 * Whether two component vectors are exactly identical.
 */
export function sameComponents(
  left: readonly number[],
  right: readonly number[],
): boolean {
  return (
    left.length === right.length &&
    left.every(
      (component: number, index: number): boolean => component === right[index],
    )
  );
}
