import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieMotionImport,
} from "@automovie/interface";

/** Copy the nodes of a file as links of a recorded body, all of them and in their order. */
export function clipLinks(
  nodes: readonly IAutoMovieExternalMotionNodeInspection[],
): IAutoMovieMotionImport.ILink[] {
  return nodes.map(
    ({ id, parent, transform }): IAutoMovieMotionImport.ILink => ({
      id,
      parent,
      rest: structuredClone(transform),
    }),
  );
}
