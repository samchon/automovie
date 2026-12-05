import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import { drawGoalBuild } from "./drawGoalBuild";
import { postsGoalBuild } from "./postsGoalBuild";
import { AutoMovieArchetypeFieldGoal } from "../../sport/AutoMovieArchetypeFieldGoal";

/** A rectangular field, court or ice goal with a scoring opening. */
export function createFieldGoalArchetype(
  params: AutoMovieArchetypeFieldGoal.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeFieldGoal.Dimension
> {
  const kind: AutoMovieArchetypeFieldGoal.Kind =
    params.kind === undefined ? "footballGoal" : params.kind;

  const {
    builder,
    d,
  }: ReturnType<
    typeof drawGoalBuild<AutoMovieArchetypeFieldGoal.Affordance>
  > = drawGoalBuild(kind, params, seed);
  rectangularGoal(
    builder,
    d,
    kind === "iceHockeyGoal" || kind === "lacrosseGoal",
  );
  return builder.build(d.mass!);
}

/**
 * The builder for this field or court apparatus.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;

/**
 * The saved goal dimensions in their local units.
 */
type Drawn = Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;

/**
 * Build two posts and a crossbar around the scoring opening. Field goals and
 * handball use square sections, while ice hockey and lacrosse use pipes. The
 * mouth lies in the goal plane.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 * Parameter round: Whether the frame uses pipes.
 */
function rectangularGoal(builder: Builder, d: Drawn, round: boolean): void {
  const half: number = d.width! / 2;
  const height: number = d.height!;
  const bar: number = d.bar!;
  const x: number = half + bar / 2;
  const color: string = round ? "#d53635" : "#f7f7f7";
  for (const [id, sign] of [
    ["post-left", 1],
    ["post-right", -1],
  ] as const) {
    if (round)
      builder.rod(
        id,
        bar / 2,
        AutoMovieEngineVector3.create(sign * x, 0, 0),
        AutoMovieEngineVector3.create(sign * x, height + bar / 2, 0),
        { color },
      );
    else
      builder.box(
        id,
        AutoMovieEngineVector3.create(bar, height + bar, bar),
        AutoMovieEngineVector3.create(sign * x, (height + bar) / 2, 0),
        { color },
      );
  }
  if (round)
    builder.rod(
      "crossbar",
      bar / 2,
      AutoMovieEngineVector3.create(-x, height + bar / 2, 0),
      AutoMovieEngineVector3.create(x, height + bar / 2, 0),
      { color },
    );
  else
    builder.box(
      "crossbar",
      AutoMovieEngineVector3.create(d.width! + 2 * bar, bar, bar),
      AutoMovieEngineVector3.create(0, height + bar / 2, 0),
      { color },
    );
  builder.affordance({
    id: "crossbar",
    kind: "bar",
    symmetry: round ? "round" : "half",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height + bar / 2, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: bar,
    length: d.width! + 2 * bar,
  });
  postsGoalBuild(builder, x, height, bar);
  builder.affordance({
    id: "mouth",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: d.width!,
    height,
  });
}
