import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { openPartQuery } from "./openPartQuery";

type Opening = IAutoMovieGeometryPartSpaceCompiled.IOpening;
type Solids = readonly IAutoMoviePhysicalShape[];

/** Keep the bounds of the placed solids for every opening, and its passage reader for every state. */
export function openingBlockers(registry: IAutoMovieCompilerRegistry) {
  const bounds = openPartQuery<
    Solids, ReturnType<typeof AutoMovieGeometryModel.prepareOpeningBlockers>, never, never
  >(registry, () => ({
    name: "partModel.openingBounds",
    opaque: true,
    execute: (_context, { input }) => ({
      success: true,
      value: AutoMovieGeometryModel.prepareOpeningBlockers(input),
    }),
  }));
  const passage = openPartQuery<
    { readonly opening: Opening; readonly blockers: Solids },
    ReturnType<typeof AutoMovieGeometryModel.preparePartOpeningPassage>,
    never,
    never
  >(registry, () => ({
    name: "partModel.openingPassage",
    opaque: true,
    execute: (_context, { input }) => ({
      success: true,
      value: AutoMovieGeometryModel.preparePartOpeningPassage(input.opening, input.blockers),
    }),
  }));
  return {
    select: (context: IAutoMovieCompilerQueryContext, opening: Opening, solids: Solids) =>
      bounds(context, { input: solids }).value(opening),
    prepare: (context: IAutoMovieCompilerQueryContext, opening: Opening, blockers: Solids) =>
      passage(context, { input: { opening, blockers } }).value,
  };
}
