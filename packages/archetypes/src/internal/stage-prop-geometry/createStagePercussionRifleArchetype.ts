import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStagePercussionRifle } from "../../weapons/AutoMovieArchetypeStagePercussionRifle";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "./STAGE_PERCUSSION_RIFLE_PROFILE";
import { buildStagePeriodGunConstruction } from "./buildStagePeriodGunConstruction";
import { layStagePeriodGunConstruction } from "./layStagePeriodGunConstruction";

/** An inert percussion rifle silhouette for the screen. */
export function createStagePercussionRifleArchetype(
  params: AutoMovieArchetypeStagePercussionRifle.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeStagePercussionRifle.Affordance,
  AutoMovieArchetypeStagePercussionRifle.Dimension
> {
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStagePercussionRifle.Affordance,
    AutoMovieArchetypeStagePercussionRifle.Dimension
  > =
    layStagePeriodGunConstruction<AutoMovieArchetypeStagePercussionRifle.Lock>(
      STAGE_PERCUSSION_RIFLE_PROFILE,
      params.id ?? "stagePercussionRifle",
    );
  const breech: number = STAGE_PERCUSSION_RIFLE_PROFILE.overall - STAGE_PERCUSSION_RIFLE_PROFILE.barrel;

  // The nipple stands up on the right of the breech; the hammer pivots
  // behind it and its face rests on the nipple.
  builder.rod(
    "nipple",
    0.003,
    AutoMovieEngineVector3.create(0.012, 0.004, breech + 0.01),
    AutoMovieEngineVector3.create(0.012, 0.016, breech + 0.01),
    {
      color: "#55595f",
    },
  );
  builder.box(
    "hammer",
    AutoMovieEngineVector3.create(0.008, 0.045, 0.01),
    AutoMovieEngineVector3.create(0.014, 0.01, breech - 0.025),
    {
      color: "#55595f",
    },
  );
  builder.affordance({
    id: "nipple",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0.012, 0.016, breech + 0.01),
    ),
    extent: null,
  });
  builder.affordance({
    id: "hammer",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0.014, 0.034, breech - 0.025),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  return buildStagePeriodGunConstruction(
    builder,
    STAGE_PERCUSSION_RIFLE_PROFILE,
  );
}
