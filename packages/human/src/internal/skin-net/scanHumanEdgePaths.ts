/**
 * Find ambiguous material edges before any descendant inherits a span.
 * A child may split again in either direction, but an edge may have only
 * one parent and may never reappear after subdivision.
 *
 * @returns The physical edges superseded by these paths.
 */
export function scanHumanEdgePaths(
  splits: readonly Int32Array[],
  key: (a: number, b: number) => string,
  conflict: (edge: string, kind: "path" | "child") => void,
): ReadonlySet<string> {
  const divided: Set<string> = new Set();
  const children: Set<string> = new Set();
  for (const path of splits) {
    const parent: string = key(path[0]!, path[path.length - 1]!);
    if (divided.has(parent) || new Set(path).size !== path.length)
      conflict(parent, "path");
    divided.add(parent);
    for (let i: number = 1; i < path.length; ++i) {
      const child: string = key(path[i - 1]!, path[i]!);
      if (divided.has(child) || children.has(child)) conflict(child, "child");
      children.add(child);
    }
  }
  return divided;
}
