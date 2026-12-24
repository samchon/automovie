import type { IAutoMovieCompilerOwner } from "@automovie/interface";

/**
 * Name one root as a text that no other root gives.
 *
 * @todo Two kinds share their ids here. Each kind has to state that itself, so
 *   that a new kind changes no line of the session.
 */
export function rootKey({ type, id }: IAutoMovieCompilerOwner): string {
  const kind: string = type === "supplied-model" ? "model" : type;
  return `${kind.length}:${kind}:${id}`;
}
