/** Resolve authored fields such as darts[0].depth in the compiler's path syntax. */
export function fieldPath(path: string): (string | number)[] {
  return Array.from(path.matchAll(/[^.[\]]+|\[(\d+)\]/g), ([part, index]) =>
    index === undefined ? part : Number(index),
  );
}
