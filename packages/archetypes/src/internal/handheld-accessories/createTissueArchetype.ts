import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { type IParams, prepare } from "./GroomingPropDraw";

import { AutoMovieArchetypeTissue } from "../../props/AutoMovieArchetypeTissue";

/** Build a flat tissue centred in the XZ plane with its bottom at Y zero. */
export function createTissueArchetype(
  params: Pick<
    IParams,
    "id" | "length" | "width" | "mass" | "thickness"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTissue.Affordance,
  AutoMovieArchetypeTissue.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepare<AutoMovieArchetypeTissue.Affordance>
  > = prepare<AutoMovieArchetypeTissue.Affordance>(
    "tissue",
    params,
    seed,
  );
  const length: number = d.length!;
  const width: number = d.width!;
  const thick: number = d.thickness ?? width;

  builder.box(
    "sheet",
    AutoMovieEngineVector3.create(width, thick, length),
    AutoMovieEngineVector3.create(0, thick / 2, 0),
    { color: "#f6f4f0" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, thick / 2, 0),
    ),
    extent: null,
    grip: "precision",
    aperture: thick,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, thick, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  return builder.build(d.mass!);
}
