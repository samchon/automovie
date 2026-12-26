import { isPortableSegment } from "./isPortableSegment";

/**
 * Validate a workspace member path relative to the workspace root.
 *
 * A member path uses forward slashes, stays inside the workspace root and
 * uses only portable folder names accepted across supported file systems.
 *
 * @param member Relative member path with forward slashes.
 * @returns The validated member path.
 * @throws When the path is empty, absolute, contains backslashes, traverses
 *   outside the root or includes a nonportable segment.
 */
export function assertMemberPath(member: string): string {
  if (member === "")
    throw new Error("Invalid workspace member path: path must not be empty.");
  if (member.includes("\\"))
    throw new Error(
      `Invalid workspace member ${JSON.stringify(member)}: use forward slashes.`,
    );
  if (member.startsWith("/") || /^[a-zA-Z]:/u.test(member))
    throw new Error(
      `Invalid workspace member ${JSON.stringify(member)}: path must stay relative to the workspace root.`,
    );
  const segments: string[] = member.split("/");
  for (const segment of segments) {
    if (segment === "" || segment === "." || segment === "..")
      throw new Error(
        `Invalid workspace member ${JSON.stringify(member)}: path must stay inside the workspace root without "." or ".." segments.`,
      );
    if (!isPortableSegment(segment))
      throw new Error(
        `Invalid workspace member ${JSON.stringify(member)}: segment ${JSON.stringify(segment)} is not a portable folder name.`,
      );
  }
  return member;
}
