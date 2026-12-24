import { digest } from "../content";
import type { IMember } from "./inputs/IMember";

/** Digest of a whole declaration, from the digests of its fields. */
export function digestMember(member: IMember): string {
  return digest(
    [...member.fields].map(([name, field]) => [name, field.digest]),
  );
}
