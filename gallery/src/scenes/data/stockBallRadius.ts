import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

/** Read the radius in metres of the sports ball a scene places without a seed. */
export function stockBallRadius(kind: AutoMovieArchetypeSphericalBall.Kind): number {
  return ArchetypeRegistry.requireValue(AutoMovieArchetypeSphericalBall.create({ kind }))
    .affordance("grip").frame.translation.y;
}
