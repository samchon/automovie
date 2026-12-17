import type { IAutoMovieCompiledModel } from "@automovie/interface";

/** What a model is made of and how it meets other things. */
export interface IModelMatter extends Pick<
  IAutoMovieCompiledModel,
  | "material"
  | "acoustic"
  | "friction"
  | "kineticFriction"
  | "restitution"
  | "drag"
  | "contact"
> {}
