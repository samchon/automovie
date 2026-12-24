import type { ISelector } from "./inputs/ISelector";

/** One place in the declarations and what stood there, without any object of the session. */
export interface IRead {
  readonly collection: string;

  /** Names the root it stands in. Undefined for a list of roots. */
  readonly root: string | undefined;

  /** Undefined for the list of ids of the collection. */
  readonly id: string | undefined;

  /** Fields, slots and ids from the declaration on. Empty: the declaration itself. */
  readonly path: readonly (string | number | ISelector)[];
  readonly mode: "index" | "presence" | "value";

  /** Digest of what stood there. Undefined: it was absent. */
  readonly digest: string | undefined;
}
