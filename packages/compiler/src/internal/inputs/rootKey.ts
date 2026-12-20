import type { IAutoMovieCompilerOwner } from "@automovie/interface";

export function rootKey({ type, id }: IAutoMovieCompilerOwner): string {
  return JSON.stringify([type === "supplied-model" ? "model" : type, id]);
}
