import type { IModelMember } from "./IModelMember";

/** The part or line a name starts at, and what the rest of the name picks. */
export interface IModelName {
  /** The part or line of this model. */
  readonly member: IModelMember;

  /** The number of one published cell, or `null`. */
  readonly cell: number | null;

  /** The name inside an `assembly`, or `null`. */
  readonly inner: string | null;
}
