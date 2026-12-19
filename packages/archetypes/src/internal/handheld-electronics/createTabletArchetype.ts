import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { declareFacedDevice } from "./declareFacedDevice";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright tablet with its `screen` facing model `+Z`. */
export function createTabletArchetype(
  params: AutoMovieArchetypeTablet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTablet.Affordance,
  AutoMovieArchetypeTablet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandheldDevice("tablet", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFacedDevice(dimensions.value, params.id, "tablet", "screen"),
  );
}
