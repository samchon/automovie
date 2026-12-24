import type {
  IAutoMovieBodyMeasure, IAutoMovieCompilerSelection, IAutoMovieModelDeclaration,
  IAutoMovieTransform,
} from "@automovie/interface";

export interface IModelMount {
  /** Where the wearer carries the model. Absent where that could not be read, which has its own finding. */
  readonly frame?: IAutoMovieTransform;
  readonly measured: Readonly<Partial<IAutoMovieBodyMeasure>>;
}

export namespace IModelMount {
  export interface IPlan extends Omit<IAutoMovieModelDeclaration.IAttachment, "wearer"> {
    readonly wearer: IAutoMovieCompilerSelection<"human"> | IAutoMovieCompilerSelection<"model" | "supplied-model">;
    readonly names: readonly (keyof IAutoMovieBodyMeasure)[];
  }
}
