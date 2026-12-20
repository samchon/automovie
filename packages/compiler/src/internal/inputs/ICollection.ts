import type { IMember } from "./IMember";

export interface ICollection {
  readonly members: ReadonlyMap<string, IMember>;
  readonly revision: number;
}
