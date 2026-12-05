import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";
import { caseBodyHandheldDevice } from "./caseBodyHandheldDevice";
import { drawHandheldDevice } from "./drawHandheldDevice";
import { frontHandheldDevice } from "./frontHandheldDevice";
import { smallGripsHandheldDevice } from "./smallGripsHandheldDevice";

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
    typeof drawHandheldDevice<AutoMovieArchetypeRemote.Affordance>
  > = drawHandheldDevice<AutoMovieArchetypeRemote.Affordance>(
    "remote",
    "remote control",
    params,
    seed,
  );
  const {
    width,
    height,
    thickness: depth,
  }: Record<HandheldDeviceDimension, number> = size;
  caseBodyHandheldDevice(builder, width, height, depth);
  for (const affordance of smallGripsHandheldDevice(width, height, depth))
    builder.affordance(affordance);

  builder.affordance({
    id: "button",
    kind: "button",
    frame: frontHandheldDevice(height * 0.75, depth),
    extent: null,
  });
  return builder.build(size.mass);
}
