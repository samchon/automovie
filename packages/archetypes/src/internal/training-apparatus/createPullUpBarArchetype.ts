import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypePullUpBar } from "../../gym/AutoMovieArchetypePullUpBar";

import { PULL_UP_BAR_BANDS } from "./PULL_UP_BAR_BANDS";

import { PULL_UP_BAR_UNITS } from "./PULL_UP_BAR_UNITS";

import { PULL_UP_BAR_UPRIGHT } from "./PULL_UP_BAR_UPRIGHT";

/**
 * A bar to hang from: a gym's pull-up bar or gymnastics' horizontal bar, a
 * round bar level between two uprights.
 */
export function createPullUpBarArchetype(
  params: AutoMovieArchetypePullUpBar.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePullUpBar.Affordance,
  AutoMovieArchetypePullUpBar.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePullUpBar.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypePullUpBar.Dimension>(
      "pullUpBar",
      PULL_UP_BAR_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypePullUpBar.Kind = params.kind;
  const d: Record<AutoMovieArchetypePullUpBar.Dimension, number> = draw.dimensions(
    PULL_UP_BAR_BANDS[kind],
    PULL_UP_BAR_BANDS,
  );
  const half: number = d.length / 2;
  const height: number = d.height;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePullUpBar.Affordance,
    AutoMovieArchetypePullUpBar.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: kind === "gym" ? "pull-up bar" : "horizontal bar",
    draw,
  });
  builder.rod(
    "bar",
    d.diameter / 2,
    AutoMovieEngineVector3.create(-half, height, 0),
    AutoMovieEngineVector3.create(half, height, 0),
    { color: "#b8bcc2" },
  );
  for (const side of [1, -1])
    builder.rod(
      side === 1 ? "upright-left" : "upright-right",
      PULL_UP_BAR_UPRIGHT,
      AutoMovieEngineVector3.create(
        side * (half + PULL_UP_BAR_UPRIGHT),
        0,
        0,
      ),
      AutoMovieEngineVector3.create(
        side * (half + PULL_UP_BAR_UPRIGHT),
        height,
        0,
      ),
      { color: "#5a5f66" },
    );
  builder.affordance({
    id: "bar",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
    length: d.length,
    aperture: d.diameter,
  });
  return builder.build(d.mass);
}
