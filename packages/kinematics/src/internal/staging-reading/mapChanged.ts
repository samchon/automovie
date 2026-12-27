/** Keep the original arrays and nodes on every branch with no tracks. */
export function mapChanged<T>(
  list: readonly T[],
  bind: (one: T, index: number) => T,
): readonly T[] {
  let copy: T[] | undefined;
  for (let index: number = 0; index < list.length; ++index) {
    const one: T = list[index]!;
    const bound: T = bind(one, index);
    if (one !== bound) (copy ??= list.slice())[index] = bound;
  }
  return copy ?? list;
}
