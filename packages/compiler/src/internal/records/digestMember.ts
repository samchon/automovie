import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IMember } from "./inputs/IMember";

/** Digest of a whole declaration, from the digests of its fields. */
export function digestMember(member: IMember): string {
  return Plain.digestPlainContent(
    [...member.fields].map(([name, field]) => [name, field.digest]),
  );
}
