import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { IParams, Dimension } from "../createScenicContainer";

import type { MountedPodContact } from "./MountedPodContact";
import { draw } from "./draw";
import { pod } from "./pod";

/**
 * Build a cargo pod with both a stacking cap and a lower mounting socket.
 */
export function mountedPod(
  params: Omit<IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<MountedPodContact, Dimension> {
  const { builder, dimensions }: ReturnType<typeof draw<MountedPodContact>> =
    draw<MountedPodContact>("cargoPod", params, seed);
  const {
    width,
    depth,
    height,
    mass,
  }: Record<Dimension, number> = dimensions;
  pod(builder, width, depth, height);

  builder.affordance({
    id: "mount",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
  });
  return builder.build(mass);
}
