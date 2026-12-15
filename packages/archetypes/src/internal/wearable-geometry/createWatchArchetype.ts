import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeWatch } from "../../props/instrument/AutoMovieArchetypeWatch";
import type { IWornPropDrawParams } from "./IWornPropDrawParams";
import { WORN_PROP_DRAW_STRAP } from "./WORN_PROP_DRAW_STRAP";
import { WORN_PROP_DRAW_THIN } from "./WORN_PROP_DRAW_THIN";
import { prepareWornPropDraw } from "./prepareWornPropDraw";

/** Build a wristwatch resting dial up with its straight strap along Z. */
export function createWatchArchetype(
  params: Pick<
    IWornPropDrawParams,
    "id" | "width" | "depth" | "height" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWatch.Affordance,
  AutoMovieArchetypeWatch.Dimension
> {
  const admitted = prepareWornPropDraw<AutoMovieArchetypeWatch.Affordance>(
    "watch",
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { builder, d } = admitted.value;

  // The strap flat along Z, the case on its middle.
  builder.box(
    "strap",
    AutoMovieCoreVector3.create(
      WORN_PROP_DRAW_STRAP,
      WORN_PROP_DRAW_THIN,
      d.depth,
    ),
    AutoMovieCoreVector3.create(0, WORN_PROP_DRAW_THIN / 2, 0),
    { color: "#2c2f33" },
  );
  builder.box(
    "case",
    AutoMovieCoreVector3.create(d.width, d.height, d.width),
    AutoMovieCoreVector3.create(0, WORN_PROP_DRAW_THIN + d.height / 2, 0),
    { color: "#b9bcc0" },
  );
  builder.affordance({
    id: "hold",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, WORN_PROP_DRAW_THIN + d.height / 2, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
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
      AutoMovieCoreVector3.create(0, WORN_PROP_DRAW_THIN + d.height, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.width,
  });
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, 0, 0),
      AutoMovieCoreVector3.create(0, -1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  return { success: true, value: builder.build(d.mass) };
}
