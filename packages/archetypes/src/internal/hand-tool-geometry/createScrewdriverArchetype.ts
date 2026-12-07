import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeScrewdriver } from "../../props/AutoMovieArchetypeScrewdriver";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import type { IHandToolDrawPrepareResult } from "./IHandToolDrawPrepareResult";
import { handleHandToolDraw } from "./handleHandToolDraw";
import { prepareHandToolDraw } from "./prepareHandToolDraw";

/** Build a screwdriver with its handle from Y zero and shank along `+Y`. */
export function createScrewdriverArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass" | "blade"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeScrewdriver.Affordance,
  AutoMovieArchetypeScrewdriver.Dimension
> {
  const {
    builder,
    d,
  }: IHandToolDrawPrepareResult<"screwdriver", AutoMovieArchetypeScrewdriver.Affordance> =
    prepareHandToolDraw<"screwdriver", AutoMovieArchetypeScrewdriver.Affordance>(
      "screwdriver",
      params,
      seed,
    );
  const length: number = d.length;
  const radius: number = d.gripDiameter / 2;

  const handle: number = length - d.blade;
  handleHandToolDraw(builder, handle, radius, { round: true });

  builder.rod(
    "shank",
    0.003,
    AutoMovieEngineVector3.create(0, handle, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    { color: "#b9bcc0", density: 11 },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, length, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
