import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerSelection,
} from "@automovie/interface";

export function eachOwner(selection: IAutoMovieCompilerSelection<"shot" | "scene" | "performance" | "staging" | "sequence">):
  readonly IAutoMovieCompilerOwner[] {
  return [
    ...(selection.scope ?? []),
    { type: selection.target, id: selection.id },
  ];
}
