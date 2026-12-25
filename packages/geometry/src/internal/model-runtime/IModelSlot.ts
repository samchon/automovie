import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRequest,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/** Who calculates one kind of declaration. */
export interface IModelSlot {
  /** The products that are asked there. Any other one is read from the drawing. */
  readonly products: readonly (keyof IAutoMovieModelProducts)[];

  /** Bind it to a request, and register its queries when it is the first one. */
  readonly view: (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerModelProvider.IView;
}
