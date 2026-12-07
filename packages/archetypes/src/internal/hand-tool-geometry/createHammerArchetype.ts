import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeHammer } from "../../props/AutoMovieArchetypeHammer";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import type { IHandToolDrawPrepareResult } from "./IHandToolDrawPrepareResult";
import { handleHandToolDraw } from "./handleHandToolDraw";
import { prepareHandToolDraw } from "./prepareHandToolDraw";

/** Build a hammer with its shaft along model `+Y`. */
export function createHammerArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHammer.Affordance,
  AutoMovieArchetypeHammer.Dimension
> {
  const {
    builder,
    d,
  }: IHandToolDrawPrepareResult<"hammer", AutoMovieArchetypeHammer.Affordance> =
    prepareHandToolDraw<"hammer", AutoMovieArchetypeHammer.Affordance>(
      "hammer",
      params,
      seed,
    );
  const length: number = d.length;
  const radius: number = d.gripDiameter / 2;

  const handle: number = length - 0.03;
  handleHandToolDraw(builder, handle, radius, { atButt: true });

  builder.box(
    "head",
    AutoMovieEngineVector3.create(0.028, 0.03, 0.11),
    AutoMovieEngineVector3.create(0, length - 0.015, 0),
    { color: "#55595f", density: 11 },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, length - 0.015, 0.055),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
