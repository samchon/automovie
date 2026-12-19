import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { declareCamera } from "./declareCamera";
import { declareFacedDevice } from "./declareFacedDevice";
import { declarePhone } from "./declarePhone";
import { declareRemote } from "./declareRemote";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** A saved phone, camera, remote, tablet or two-way radio. */
export function createDeviceArchetype(
  params: AutoMovieArchetypeDevice.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDevice.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandheldDevice(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareDevice(params.kind, dimensions.value, params.id),
  );
}

/** The declaration of the drawn device's own kind. */
function declareDevice(
  kind: AutoMovieArchetypeDevice.Kind,
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDevice.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  switch (kind) {
    case "phone":
      return declarePhone(dimensions, id);
    case "camera":
      return declareCamera(dimensions, id);
    case "remote":
      return declareRemote(dimensions, id);
    case "tablet":
      return declareFacedDevice(dimensions, id, "tablet", "screen");
    case "walkieTalkie":
      return declareFacedDevice(dimensions, id, "walkie-talkie", "speaker");
  }
}
