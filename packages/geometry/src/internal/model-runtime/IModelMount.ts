import type {
  IAutoMovieBodyMeasure, IAutoMovieCompilerSelection, IAutoMovieModelDeclaration,
  IAutoMovieTransform,
} from "@automovie/interface";

export interface IModelMount {
  readonly frame: IAutoMovieTransform;
  readonly measured: Readonly<Partial<IAutoMovieBodyMeasure>>;
}

export namespace IModelMount {
  export interface IPlan extends Omit<IAutoMovieModelDeclaration.IAttachment, "wearer"> {
    readonly wearer: IAutoMovieCompilerSelection<"human"> | IAutoMovieCompilerSelection<"model" | "supplied-model">;
    readonly names: readonly (keyof IAutoMovieBodyMeasure)[];
  }
}
