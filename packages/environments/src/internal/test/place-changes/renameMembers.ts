import { rewriteData } from "./rewriteData";

/**
 * Rename members wherever a declaration, the arguments of a template or a finding names
 * them: as a value, as a key and as a step of a path. Two names may change places. A field
 * that is called like a member is renamed too, so give the names of a request alone.
 */
export function renameMembers<T>(value: T, names: Readonly<Record<string, string>>): T {
  const rename = (text: string): string =>
    text
      .split(/([./])/u)
      .map((step) => (Object.hasOwn(names, step) ? names[step]! : step))
      .join("");
  return rewriteData(value, (node) =>
    typeof node === "string"
      ? rename(node)
      : typeof node === "object" && node !== null && !Array.isArray(node)
        ? Object.fromEntries(Object.entries(node).map(([key, one]) => [rename(key), one]))
        : node,
  );
}
