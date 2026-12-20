import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { declareFacedDevice } from "./declareFacedDevice";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright two-way radio with its `speaker` facing model `+Z`. */
export function createRadioArchetype(
  params: AutoMovieArchetypeRadio.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRadio.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  return declareFacedDevice({
    type: "model", location: params.location, id: params.id ?? "device",
    draw: drawHandheldDevice("walkieTalkie", params, seed),
  }, "walkie-talkie", "speaker");
}
