/** The other declaration package cannot supply even a type or a test fixture. */
export function declarationPeer(member: string): string | undefined {
  if (member === "archetypes") return "environments";
  if (member === "environments") return "archetypes";
  return undefined;
}
