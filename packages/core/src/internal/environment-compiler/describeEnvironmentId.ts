/**
 * Why a name cannot stand in an anchor's path, or `null` for one that can. A
 * slash joins names, so none holds one.
 */
export function describeEnvironmentId(id: string): string | null {
  if (id.length === 0) return "the name is empty";
  if (id.trim() !== id) return `the name "${id}" has spaces at its ends`;
  if (id.includes("/")) return `the name "${id}" holds a slash`;
  return null;
}
