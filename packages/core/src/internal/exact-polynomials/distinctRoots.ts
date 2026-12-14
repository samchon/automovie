/** Sort `roots` ascending in place and return them without repeats. */
export function distinctRoots(roots: number[]): number[] {
  roots.sort((a: number, b: number): number => a - b);
  return roots.filter(
    (root: number, index: number): boolean =>
      index === 0 || root !== roots[index - 1],
  );
}
