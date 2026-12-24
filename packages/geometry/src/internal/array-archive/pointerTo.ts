/** The JSON Pointer (RFC 6901) of a member. */
export function pointerTo(parent: string, member: string | number): string {
  return `${parent}/${String(member).replace(/~/g, "~0").replace(/\//g, "~1")}`;
}
