import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageShaftProp } from "../AutoMovieArchetypeStageShaftProp";
import { StageShaftConstruction } from "./StageShaftConstruction";

/*
 * Padded shaft stage prop.
 *
 * A digital upright shaft with a solid padded outline and one primary grip for
 * actor posing.
 * Parameter params: The scene identity and optional total display height in metres,
 * with a choice of profile.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createStageShaftProp(
  params: AutoMovieArchetypeStageShaftProp.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageShaftProp.Affordance,
  AutoMovieArchetypeStageShaftProp.Dimension
> {
  const kind: AutoMovieArchetypeStageShaftProp.Kind = params.kind;
  return StageShaftConstruction(kind, params, seed, 0.8, (builder, height) => {
    const radius: number = (kind === "shuo" ? 0.052 : 0.027) * height;
    const lower: number = (kind === "shuo" ? 0.68 : 0.78) * height;
    builder.rod(
      "ornament",
      radius,
      AutoMovieEngineVector3.create(0, lower, 0),
      AutoMovieEngineVector3.create(0, height - radius, 0),
      {
        color: "#968ccc",
        round: true,
      },
    );
    if (kind === "halberd")
      builder.rod(
        "sideOrnament",
        0.058 * height,
        AutoMovieEngineVector3.create(0, 0.83 * height, 0),
        AutoMovieEngineVector3.create(0.15 * height, 0.8 * height, 0),
        { color: "#bca6df", round: true },
      );
  });
}
