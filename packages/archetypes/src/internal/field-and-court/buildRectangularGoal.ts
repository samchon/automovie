import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { FieldGoalBuilder } from "./FieldGoalBuilder";
import type { FieldGoalDrawn } from "./FieldGoalDrawn";
import { postsGoalBuild } from "./postsGoalBuild";

/**
 * Build two posts and a crossbar around the scoring opening. Field goals and
 * handball use square sections, while ice hockey and lacrosse use pipes. The
 * mouth lies in the goal plane.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 * @param round Whether the frame uses pipes.
 */
export function buildRectangularGoal(
  builder: FieldGoalBuilder,
  d: FieldGoalDrawn,
  round: boolean,
): void {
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
        AutoMovieCoreVector3.create(sign * x, 0, 0),
        AutoMovieCoreVector3.create(sign * x, height + bar / 2, 0),
        { color },
      );
    else
      builder.box(
        id,
        AutoMovieCoreVector3.create(bar, height + bar, bar),
        AutoMovieCoreVector3.create(sign * x, (height + bar) / 2, 0),
        { color },
      );
  }
  if (round)
    builder.rod(
      "crossbar",
      bar / 2,
      AutoMovieCoreVector3.create(-x, height + bar / 2, 0),
      AutoMovieCoreVector3.create(x, height + bar / 2, 0),
      { color },
    );
  else
    builder.box(
      "crossbar",
      AutoMovieCoreVector3.create(d.width! + 2 * bar, bar, bar),
      AutoMovieCoreVector3.create(0, height + bar / 2, 0),
      { color },
    );
  builder.affordance({
    id: "crossbar",
    kind: "bar",
    symmetry: round ? "round" : "half",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, height + bar / 2, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(1, 0, 0),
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
      AutoMovieCoreVector3.create(0, 0, 0),
    ),
    extent: null,
    width: d.width!,
    height,
  });
}
