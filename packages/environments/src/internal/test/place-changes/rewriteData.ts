/**
 * Copy plain data and let each value be exchanged, the inner ones first.
 *
 * @param edit Takes a value whose members are exchanged already and the keys that lead to it.
 */
export function rewriteData<T>(
  value: T,
  edit: (value: unknown, path: readonly string[]) => unknown,
): T {
  const visit = (node: unknown, path: readonly string[]): unknown =>
    edit(
      Array.isArray(node)
        ? node.map((one, i) => visit(one, [...path, String(i)]))
        : typeof node === "object" && node !== null
          ? Object.fromEntries(
              Object.entries(node).map(([key, one]) => [key, visit(one, [...path, key])]),
            )
          : node,
      path,
    );
  return visit(value, []) as T;
}
