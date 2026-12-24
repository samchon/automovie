import { AutoMovieArchetypeTarget } from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";

/** The model `target` on its stand, whose face is so many metres ahead and looks back. */
export function archeryTarget({ x, face }: { readonly x: number; readonly face: number }): IPlacedModel {
  const { depth, layer } = AutoMovieArchetypeTarget.REFERENCE.archery;
  // Its back is at its origin. The mass is chosen.
  return placeModel({ declaration: AutoMovieArchetypeTarget.create({ location: here(), id: "target", kind: "archery", mass: 25 }), at: { x, y: 0, z: face + depth! + layer! }, facing: 180, fixed: true });
}
