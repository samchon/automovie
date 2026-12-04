import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import * as HandToolDraw from "./HandToolDraw";

import { AutoMovieArchetypeFork } from "../../props/AutoMovieArchetypeFork";

/** Build a steel fork with its butt at Y zero and tines toward `+Y`. */
export function createForkArchetype(
  params: Pick<
    HandToolDraw.IParams,
    "id" | "length" | "gripDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFork.Affordance,
  AutoMovieArchetypeFork.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof HandToolDraw.prepare<AutoMovieArchetypeFork.Affordance>
  > = HandToolDraw.prepare<AutoMovieArchetypeFork.Affordance>(
    "fork",
    params,
    seed,
  );
  const length: number = d.length!;
  const radius: number = d.gripDiameter! / 2;

  const handle: number = length - HandToolDraw.TINES.length;
  HandToolDraw.handle(builder, handle, radius, {
    steel: true,
    precision: true,
  });
  builder.box(
    "tines",
    AutoMovieEngineVector3.create(
      HandToolDraw.TINES.width,
      HandToolDraw.TINES.length,
      0.002,
    ),
    AutoMovieEngineVector3.create(
      0,
      handle + HandToolDraw.TINES.length / 2,
      0,
    ),
    { color: "#b9bcc0", surface: "steel" },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, length, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass!, { rests: "steel" });
}
