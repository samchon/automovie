import type {
  IAutoMovieConstructionProfileBody,
  IAutoMovieConstructionProfileRealize,
  IAutoMovieConstructionProfileSource,
  IAutoMovieConstructionState,
  IAutoMoviePreparedConstructionProfile,
  IAutoMovieSolidBody,
} from "@automovie/interface";

import { appendConstructionProfileBody } from "./appendConstructionProfileBody";
import { constructionProfileRealizeEqual } from "./constructionProfileRealizeEqual";
import { createConstructionProfile } from "./createConstructionProfile";
import { restoreConstructionState } from "../solid-construction/restoreConstructionState";
import { snapConstructionState } from "../solid-construction/snapConstructionState";

export function constructionProfileRealize(
  node: IAutoMovieConstructionProfileRealize.INode,
  context: ReadonlyMap<string, IAutoMovieConstructionProfileSource> | undefined,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  tolerance: number,
): void {
  const snapshot: IAutoMovieConstructionState.ISnapshot =
    snapConstructionState(body, state);
  try {
    const source: IAutoMovieConstructionProfileSource | undefined =
      context?.get(node.name);
    const { type: _type, ...definition }: typeof node = node;
    if (source === undefined || !constructionProfileRealizeEqual(definition, source.definition))
      throw new Error(
        "The invocation has no matching complete original profile declaration.",
      );
    const prepared: IAutoMoviePreparedConstructionProfile.IPrepared =
      createConstructionProfile(source);
    const ends: IAutoMovieConstructionProfileBody.IEnd[] =
      appendConstructionProfileBody(
        body,
        prepared,
        tolerance,
      );
    for (let index: number = snapshot.faces; index < body.faces.length; index++)
      state.faces.set(body.faces[index]!.surface.name, index);
    (state.profiles ??= []).push(prepared);
    (state.profileEnds ??= []).push(...ends);
  } catch (error: unknown) {
    restoreConstructionState(body, state, snapshot);
    state.diagnostics.push({
      node: node.name,
      contract: "profile source",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}
