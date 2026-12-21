import type { IAutoMovieCompilerOwner } from "@automovie/interface";

export function rootKey({ type, id }: IAutoMovieCompilerOwner): string {
  const kind: string = type === "supplied-model" ? "model" : type;
  return `${kind.length}:${kind}:${id}`;
}
