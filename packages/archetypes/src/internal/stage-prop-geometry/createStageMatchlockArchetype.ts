import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStageMatchlock } from "../../weapons/AutoMovieArchetypeStageMatchlock";
import { STAGE_MATCHLOCK_PROFILE } from "./STAGE_MATCHLOCK_PROFILE";
import { buildStagePeriodGunConstruction } from "./buildStagePeriodGunConstruction";
import { layStagePeriodGunConstruction } from "./layStagePeriodGunConstruction";

/** An inert matchlock silhouette for the screen. */
export function createStageMatchlockArchetype(
  params: AutoMovieArchetypeStageMatchlock.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeStageMatchlock.Affordance,
  AutoMovieArchetypeStageMatchlock.Dimension
> {
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageMatchlock.Affordance,
    AutoMovieArchetypeStageMatchlock.Dimension
  > = layStagePeriodGunConstruction<AutoMovieArchetypeStageMatchlock.Lock>(
    STAGE_MATCHLOCK_PROFILE,
    params.id ?? "stageMatchlock",
  );
  const breech: number = STAGE_MATCHLOCK_PROFILE.overall - STAGE_MATCHLOCK_PROFILE.barrel;

  // The pan sits on the right of the breech; the serpentine pivots behind it
  // and its upper jaw holds the match over the pan.
  builder.box(
    "pan",
    AutoMovieEngineVector3.create(0.02, 0.008, 0.03),
    AutoMovieEngineVector3.create(0.02, 0.005, breech + 0.02),
    {
      color: "#55595f",
    },
  );
  builder.box(
    "serpentine",
    AutoMovieEngineVector3.create(0.008, 0.07, 0.012),
    AutoMovieEngineVector3.create(0.025, 0.0, breech - 0.04),
    {
      color: "#55595f",
    },
  );
  builder.rod(
    "match",
    0.004,
    AutoMovieEngineVector3.create(0.025, 0.035, breech - 0.04),
    AutoMovieEngineVector3.create(0.022, 0.012, breech + 0.02),
    { color: "#3b2a1e" },
  );
  builder.affordance({
    id: "pan",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0.02, 0.009, breech + 0.02),
    ),
    extent: null,
  });
  builder.affordance({
    id: "serpentine",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0.029, -0.03, breech - 0.04),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "match",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0.022, 0.012, breech + 0.02),
    ),
    extent: null,
  });
  return buildStagePeriodGunConstruction(builder, STAGE_MATCHLOCK_PROFILE);
}
