/** Swap the leading `left` / `right` side prefix on a bone or joint name, if present. */
export function mirrorBoneName(name: string): string | undefined {
  if (name.startsWith("right")) return `left${name.slice(5)}`;
  if (name.startsWith("left")) return `right${name.slice(4)}`;
  return undefined;
}
