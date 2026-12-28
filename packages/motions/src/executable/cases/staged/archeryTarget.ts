import { AutoMovieArchetypeTarget } from "@automovie/archetypes";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { partModel } from "./partModel";

/** The model `target` on its stand, whose face is so many metres ahead and looks back. */
export function archeryTarget({ x, face }: { readonly x: number; readonly face: number }): IPlacedModel {
  const { depth, layer } = AutoMovieArchetypeTarget.REFERENCE.archery;
  // Its back is at its origin. The mass is chosen.
  return placeModel({ declaration: partModel("target", AutoMovieArchetypeTarget.part({ kind: "archery", massKg: 25 })), at: { x, y: 0, z: face + depth! + layer! }, facing: 180, fixed: true });
}
