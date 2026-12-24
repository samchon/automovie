import type { IMember } from "./IMember";

/** The declarations of one kind in one scope, by id. */
export interface ICollection {
  readonly members: ReadonlyMap<string, IMember>;

  /** Digest of the ids in their order, made when it is first asked for. */
  ids?: string;
}
