import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { declarePushButton } from "./declarePushButton";
import { declareRockerSwitch } from "./declareRockerSwitch";
import { drawPushButton } from "./drawPushButton";
import { drawRockerSwitch } from "./drawRockerSwitch";

/** Hand a wall control on to the builder of its kind. */
export function createSwitchArchetype(
  params: AutoMovieArchetypeSwitch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwitch.Affordance,
  AutoMovieArchetypeSwitch.Dimension
> {
  switch (params.kind) {
    case "rocker":
      return declareRockerSwitch(params, drawRockerSwitch(params, seed));
    case "button":
      return declarePushButton(params, drawPushButton(params, seed));
  }
}
