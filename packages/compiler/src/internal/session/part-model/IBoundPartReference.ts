import type { IPartGiven } from "./IPartGiven";
import type { IPartModelKey } from "./IPartModelKey";

/** One occurrence of a registered model. */
export interface IBoundPartReference {
  /** Exact selected owner path. The root has no owners. */
  readonly scope?: IPartModelKey["scope"];

  /** Keep recursion through this declaration in the assembler's cycle check. */
  readonly cyclic?: true;

  /** Place of the reference in the declaration. */
  readonly at: readonly (string | number)[];

  /** Authored copy ordinals from the outermost repeated use to this one. */
  readonly iterations?: readonly number[];

  /** What the occurrence gives to the model. Absent, the model stands as it is declared. */
  readonly given?: IPartGiven;
}
