import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { declareControl } from "./declareControl";
import { declareSelectorDial } from "./declareSelectorDial";
import { drawLever } from "./drawLever";
import { drawSelectorDial } from "./drawSelectorDial";

/** Hand a control on to the builder of its kind. */
export function createControlArchetype(
  params: AutoMovieArchetypeControl.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeControl.Affordance,
  AutoMovieArchetypeControl.Dimension
> {
  switch (params.kind) {
    case "lever":
      return declareControl(drawLever(params, seed), params);
    case "dial":
      return declareSelectorDial(drawSelectorDial(params, seed), params);
  }
}
