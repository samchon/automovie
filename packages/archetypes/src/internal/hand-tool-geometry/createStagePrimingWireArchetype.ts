import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareStagePrimingWire } from "./declareStagePrimingWire";
import { drawHandTool } from "./drawHandTool";

/** Declare a field gun's priming wire. */
export function createStagePrimingWireArchetype(
  params: AutoMovieArchetypeStagePrimingWire.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStagePrimingWire.Affordance,
  HandToolDrawDimension
> {
  const { colors: _colors, ...sizes } = params;
  return declareStagePrimingWire(
    params,
    drawHandTool("primingWire", sizes, seed),
  );
}
