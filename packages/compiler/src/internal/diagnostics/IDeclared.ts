import type { ICollection } from "../records/inputs/ICollection";
import type { IRoot } from "../records/inputs/IRoot";

/** What a finding needs of the declarations to name its place in them. */
export interface IDeclared {
  readonly roots: ReadonlyMap<string, Pick<IRoot, "locations" | "scopes">>;
  readonly collections: ReadonlyMap<string, ICollection>;
}
