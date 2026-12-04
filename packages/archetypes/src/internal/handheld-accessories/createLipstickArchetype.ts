import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import * as GroomingPropDraw from "./GroomingPropDraw";

import { AutoMovieArchetypeLipstick } from "../../props/AutoMovieArchetypeLipstick";

/** Build a horizontal lipstick case with its exposed bullet facing `+Z`. */
export function createLipstickArchetype(
  params: Pick<
    GroomingPropDraw.IParams,
    "id" | "length" | "width" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLipstick.Affordance,
  AutoMovieArchetypeLipstick.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof GroomingPropDraw.prepare<AutoMovieArchetypeLipstick.Affordance>
  > = GroomingPropDraw.prepare<AutoMovieArchetypeLipstick.Affordance>(
    "lipstick",
    params,
    seed,
  );
  const length: number = d.length!;
  const width: number = d.width!;

  // A case held in the fingers, its bullet out of its far end.
  builder.rod(
    "case",
    width / 2,
    AutoMovieEngineVector3.create(0, width / 2, 0),
    AutoMovieEngineVector3.create(
      0,
      width / 2,
      length - GroomingPropDraw.BULLET,
    ),
    { color: "#1d1f22" },
  );
  builder.rod(
    "bullet",
    width * 0.3,
    AutoMovieEngineVector3.create(
      0,
      width / 2,
      length - GroomingPropDraw.BULLET,
    ),
    AutoMovieEngineVector3.create(0, width / 2, length),
    { color: "#b22234" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        width / 2,
        (length - GroomingPropDraw.BULLET) / 2,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: width,
    length: length - GroomingPropDraw.BULLET,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, width / 2, length),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass!);
}
