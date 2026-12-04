import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import * as WornPropDraw from "./WornPropDraw";

import { AutoMovieArchetypeWatch } from "../../props/AutoMovieArchetypeWatch";

/** Build a wristwatch resting dial up with its straight strap along Z. */
export function createWatchArchetype(
  params: Pick<
    WornPropDraw.IParams,
    "id" | "width" | "depth" | "height" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWatch.Affordance,
  AutoMovieArchetypeWatch.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof WornPropDraw.prepare<AutoMovieArchetypeWatch.Affordance>
  > = WornPropDraw.prepare<AutoMovieArchetypeWatch.Affordance>(
    "watch",
    params,
    seed,
  );

  // The strap flat along Z, the case on its middle.
  builder.box(
    "strap",
    AutoMovieEngineVector3.create(
      WornPropDraw.STRAP,
      WornPropDraw.THIN,
      d.depth,
    ),
    AutoMovieEngineVector3.create(0, WornPropDraw.THIN / 2, 0),
    { color: "#2c2f33" },
  );
  builder.box(
    "case",
    AutoMovieEngineVector3.create(d.width, d.height, d.width),
    AutoMovieEngineVector3.create(0, WornPropDraw.THIN + d.height / 2, 0),
    { color: "#b9bcc0" },
  );
  builder.affordance({
    id: "hold",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, WornPropDraw.THIN + d.height / 2, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: d.width,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, WornPropDraw.THIN + d.height, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.width,
  });
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
