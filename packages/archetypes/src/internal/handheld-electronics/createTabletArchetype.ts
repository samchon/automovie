import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { declareFacedDevice } from "./declareFacedDevice";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright tablet with its `screen` facing model `+Z`. */
export function createTabletArchetype(
  params: AutoMovieArchetypeTablet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTablet.Affordance,
  AutoMovieArchetypeTablet.Dimension
> {
  return declareFacedDevice({
    type: "model", location: params.location, id: params.id ?? "device",
    draw: drawHandheldDevice("tablet", params, seed),
  }, "tablet", "screen");
}
