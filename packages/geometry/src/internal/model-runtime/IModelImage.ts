import type { IModelMirror } from "./IModelMirror";

/** What the compiler makes as the mirror image of a stated part, joint or site. */
export interface IModelImage {
  /** Id of what it is the image of. */
  readonly of: string;
  readonly mirror: IModelMirror;
}
