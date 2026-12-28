import type { IPartGiven } from "./IPartGiven";

/** One occurrence of a registered model. */
export interface IBoundPartReference {
  /** Place of the reference in the declaration. */
  readonly at: readonly (string | number)[];

  /** What the occurrence gives to the model. Absent, the model stands as it is declared. */
  readonly given?: IPartGiven;
}
