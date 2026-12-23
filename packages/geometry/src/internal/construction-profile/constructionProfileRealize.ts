import type { IAutoMovieConstructionNodeProfile } from "@automovie/interface";

import type { IAutoMovieConstructionProfileSource } from "../../geometry/construction/IAutoMovieConstructionProfileSource";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import { constructionProfileRealizeEqual } from "./constructionProfileRealizeEqual";
import { realizeProfileSource } from "./realizeProfileSource";

export function constructionProfileRealize(
  node: IAutoMovieConstructionNodeProfile,
  context: ReadonlyMap<string, IAutoMovieConstructionProfileSource> | undefined,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  tolerance: number,
): void {
  const source: IAutoMovieConstructionProfileSource | undefined =
    context?.get(node.name);
  const { type: _type, ...definition } = node;
  if (
    source === undefined ||
    !constructionProfileRealizeEqual(definition, source.definition)
  ) {
    state.diagnostics.push({
      node: node.name,
      contract: "profile source",
      detail: "The invocation has no matching complete original profile declaration.",
    });
    return;
  }
  realizeProfileSource(source, "profile source", body, state, tolerance);
}
