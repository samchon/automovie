import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import * as HandToolDraw from "./HandToolDraw";

import { AutoMovieArchetypeScrewdriver } from "../../props/AutoMovieArchetypeScrewdriver";

/** Build a screwdriver with its handle from Y zero and shank along `+Y`. */
export function createScrewdriverArchetype(
  params: Pick<
    HandToolDraw.IParams,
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
  }: ReturnType<
    typeof HandToolDraw.prepare<AutoMovieArchetypeScrewdriver.Affordance>
  > = HandToolDraw.prepare<AutoMovieArchetypeScrewdriver.Affordance>(
    "screwdriver",
    params,
    seed,
  );
  const length: number = d.length!;
  const radius: number = d.gripDiameter! / 2;

  const handle: number = length - d.blade!;
  HandToolDraw.handle(builder, handle, radius, { round: true });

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
  return builder.build(d.mass!);
}
