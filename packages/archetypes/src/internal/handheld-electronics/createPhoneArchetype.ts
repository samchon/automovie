import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import * as HandheldDevice from "./HandheldDevice";

import { AutoMovieArchetypePhone } from "../../props/AutoMovieArchetypePhone";

/** Build the phone upright on its bottom edge, facing model `+Z`. */
export function createPhoneArchetype(
  params: AutoMovieArchetypePhone.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypePhone.Dimension
> {
  const {
    builder,
    size,
  }: ReturnType<
    typeof HandheldDevice.draw<AutoMovieArchetypePhone.Affordance>
  > = HandheldDevice.draw<AutoMovieArchetypePhone.Affordance>(
    "phone",
    "smartphone",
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
    id: "screen",
    kind: "surface",
    direction: "normal",
    frame: HandheldDevice.front(height / 2, depth),
    extent: null,
    width: width * 0.94,
    depth: height * 0.94,
  });
  builder.affordance({
    id: "lens",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height * 0.9, -depth / 2),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(-1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(size.mass);
}
