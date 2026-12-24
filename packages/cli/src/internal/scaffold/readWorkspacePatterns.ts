/**
 * Read the `packages` list of a parsed `pnpm-workspace.yaml`.
 *
 * @throws When it is anything but a list of texts.
 */
export function readWorkspacePatterns(value: unknown): readonly string[] {
  if (value === undefined || value === null) return [];
  if (
    Array.isArray(value) &&
    value.every((item: unknown): item is string => typeof item === "string")
  )
    return value;
  throw new Error("packages must be a list of patterns in pnpm-workspace.yaml");
}
