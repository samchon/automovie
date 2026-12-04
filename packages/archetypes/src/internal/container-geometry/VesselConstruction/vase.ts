import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeVessel } from "../../../props/AutoMovieArchetypeVessel";

import type { VaseContact } from "./VaseContact";
import { draw } from "./draw";

/**
 * Build a vase at the model origin with a grip around the middle.
 */
export function vase(
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<VaseContact, AutoMovieArchetypeVessel.Dimension> {
  const { builder, d }: ReturnType<typeof draw<VaseContact>> =
    draw<VaseContact>("vase", params, seed);
  builder.affordance({
    id: "body",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height / 2, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: d.diameter,
  });
  return builder.build(d.mass);
}
