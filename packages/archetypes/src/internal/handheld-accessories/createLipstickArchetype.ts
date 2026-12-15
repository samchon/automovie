import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeLipstick } from "../../props/equipment/AutoMovieArchetypeLipstick";
import { GROOMING_PROP_DRAW_BULLET } from "./GROOMING_PROP_DRAW_BULLET";
import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { prepareGroomingPropDraw } from "./prepareGroomingPropDraw";

/** Build a horizontal lipstick case with its exposed bullet facing `+Z`. */
export function createLipstickArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLipstick.Affordance,
  AutoMovieArchetypeLipstick.Dimension
> {
  const admitted = prepareGroomingPropDraw<AutoMovieArchetypeLipstick.Affordance>(
    "lipstick",
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { builder, d } = admitted.value;
  const length: number = d.length!;
  const width: number = d.width!;

  // A case held in the fingers, its bullet out of its far end.
  builder.rod(
    "case",
    width / 2,
    AutoMovieCoreVector3.create(0, width / 2, 0),
    AutoMovieCoreVector3.create(
      0,
      width / 2,
      length - GROOMING_PROP_DRAW_BULLET,
    ),
    { color: "#1d1f22" },
  );
  builder.rod(
    "bullet",
    width * 0.3,
    AutoMovieCoreVector3.create(
      0,
      width / 2,
      length - GROOMING_PROP_DRAW_BULLET,
    ),
    AutoMovieCoreVector3.create(0, width / 2, length),
    { color: "#b22234" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(
        0,
        width / 2,
        (length - GROOMING_PROP_DRAW_BULLET) / 2,
      ),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: width,
    length: length - GROOMING_PROP_DRAW_BULLET,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, width / 2, length),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return { success: true, value: builder.build(d.mass!) };
}
