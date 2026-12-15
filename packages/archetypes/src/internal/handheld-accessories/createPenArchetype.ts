import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypePen } from "../../props/equipment/AutoMovieArchetypePen";
import type { IStationeryDrawParams } from "./IStationeryDrawParams";
import { prepareStationeryDraw } from "./prepareStationeryDraw";

/** Build a cylindrical pen with its base at Z zero and tip toward `+Z`. */
export function createPenArchetype(
  params: Pick<
    IStationeryDrawParams,
    "id" | "length" | "thickness" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePen.Affordance,
  AutoMovieArchetypePen.Dimension
> {
  const admitted = prepareStationeryDraw<AutoMovieArchetypePen.Affordance>(
    "pen",
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { builder, d } = admitted.value;
  const length: number = d.length!;
  const thick: number = d.thickness!;

  builder.rod(
    "barrel",
    thick / 2,
    AutoMovieCoreVector3.create(0, thick / 2, 0),
    AutoMovieCoreVector3.create(0, thick / 2, length),
    { color: "#2a4d8f" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, thick / 2, length - 0.03),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: thick,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, thick / 2, length),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  return { success: true, value: builder.build(d.mass!) };
}
