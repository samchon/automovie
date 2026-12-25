import type {
  IAutoMovieCompilerModel,
  IAutoMovieDeclaration,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { ICompilationInput } from "../motion-archive/ICompilationInput";

/** Which skins are solved. */
export interface ISkinInput {
  /** The staging, and from what it goes on. */
  readonly staging: ICompilationInput;

  /** Id of the body in it. */
  readonly body: string;

  /** The declared model that draws the body. */
  readonly model: ISkinInput.IModel;

  /** The seconds that are solved, on the clock of the staging. */
  readonly interval: IAutoMovieMotionInterval;
}
export namespace ISkinInput {
  /** The name of a declared model. */
  export type IModel = Exclude<IAutoMovieCompilerModel.ISource, IAutoMovieDeclaration>;
}
