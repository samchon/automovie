import type { IStore } from "./IStore";
import { digestContent } from "./digestContent";
import type { IMember } from "./inputs/IMember";

/** Digest of a whole declaration, from the digests of its fields, memoized lazily on the member. */
export function digestMember(member: IMember, trial?: IStore["activeTrial"]): string {
  if (member.digest !== undefined) return member.digest;
  const size = member.fields.size;
  const release = trial?.reserve(24 * size);
  try {
    trial?.debit("operations", size);
    trial?.debit("traversed", 16 * size);
    const fields = Array.from(member.fields, ([name, field]) => [name, field.digest]);
    member.digest = digestContent(fields, trial);
    return member.digest;
  } finally {
    release?.();
  }
}
