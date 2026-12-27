import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerSelection,
} from "@automovie/interface";

export function eachOwner(selection: IAutoMovieCompilerSelection<"shot" | "scene" | "staging" | "sequence" | "environment">):
  readonly IAutoMovieCompilerOwner[] {
  return [
    ...(selection.scope ?? []),
    { type: selection.target, id: selection.id },
  ];
}
