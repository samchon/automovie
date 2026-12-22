import type { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

/** Read the radius in metres of the sports ball a scene places without a seed. */
export function stockBallRadius(
  kind: AutoMovieArchetypeSphericalBall.Kind,
  compiler?: AutoMovieCompiler,
): number {
  return ArchetypeRegistry.build("createSphericalBall", { kind, grip: "power" }, undefined, compiler)
    .affordance("grip").frame.translation.y;
}
