import { IAutoMovieActionCall } from "@automovie/interface";

export function childrenOf(action: IAutoMovieActionCall): string[] {
  return typeof action.actor === "string" ? [action.actor] : action.actor;
}
