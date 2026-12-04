import type { IAutoMovieComposition } from "@automovie/interface";

/** Read a chain as one ordered sequence without rewrapping an existing sequence. */
export function readHumanActionChainParts(
  node: IAutoMovieComposition,
): readonly IAutoMovieComposition[] {
  return node.type === "sequence" ? node.parts : [node];
}
