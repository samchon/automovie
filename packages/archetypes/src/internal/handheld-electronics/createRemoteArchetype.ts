import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as HandheldDevice from "./HandheldDevice";

import { AutoMovieArchetypeRemote } from "../../props/AutoMovieArchetypeRemote";

/** Build the remote upright on its bottom edge, facing model `+Z`. */
export function createRemoteArchetype(
  params: AutoMovieArchetypeRemote.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRemote.Affordance,
  AutoMovieArchetypeRemote.Dimension
> {
  const {
    builder,
    size,
  }: ReturnType<
    typeof HandheldDevice.draw<AutoMovieArchetypeRemote.Affordance>
  > = HandheldDevice.draw<AutoMovieArchetypeRemote.Affordance>(
    "remote",
    "remote control",
    params,
    seed,
  );
  const {
    width,
    height,
    thickness: depth,
  }: Record<HandheldDevice.Dimension, number> = size;
  HandheldDevice.caseBody(builder, width, height, depth);
  for (const affordance of HandheldDevice.smallGrips(width, height, depth))
    builder.affordance(affordance);

  builder.affordance({
    id: "button",
    kind: "button",
    frame: HandheldDevice.front(height * 0.75, depth),
    extent: null,
  });
  return builder.build(size.mass);
}
