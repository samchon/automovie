import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeFoldingKnife } from "../../props/AutoMovieArchetypeFoldingKnife";
import { FOLDING_KNIFE_SIZE } from "./FOLDING_KNIFE_SIZE";

/**
 * A folding knife whose blade swings from inside its handle to open and locks
 * there.
 */
export function createFoldingKnifeArchetype(
  params: AutoMovieArchetypeFoldingKnife.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeFoldingKnife.Affordance,
  AutoMovieArchetypeFoldingKnife.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeFoldingKnife.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "foldingKnife",
      { blade: "m", handle: "m", mass: "kg" },
      undefined,
    );
  draw.derive("blade", FOLDING_KNIFE_SIZE.blade);
  draw.derive("handle", FOLDING_KNIFE_SIZE.handle);
  draw.derive("mass", FOLDING_KNIFE_SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeFoldingKnife.Affordance,
    AutoMovieArchetypeFoldingKnife.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "foldingKnife",
    name: "folding knife",
    material: "steel",
    draw,
  });
  const pivot: number = FOLDING_KNIFE_SIZE.handle - 0.008;
  builder.box(
    "handle",
    AutoMovieEngineVector3.create(
      FOLDING_KNIFE_SIZE.thickness,
      FOLDING_KNIFE_SIZE.width,
      FOLDING_KNIFE_SIZE.handle,
    ),
    AutoMovieEngineVector3.create(0, 0, FOLDING_KNIFE_SIZE.handle / 2),
    { color: "#3b3430" },
  );
  // Folded, the blade lies in the handle's slot, back from the pivot.
  builder.box(
    "blade",
    AutoMovieEngineVector3.create(
      0.002,
      FOLDING_KNIFE_SIZE.width * 0.7,
      FOLDING_KNIFE_SIZE.blade,
    ),
    AutoMovieEngineVector3.create(0, 0, pivot - FOLDING_KNIFE_SIZE.blade / 2),
    { color: "#c9ccd0" },
  );
  builder.affordance({
    id: "blade",
    kind: "hinge",
    extent: null,
    travel: 180,
    parts: ["blade"],
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, pivot),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
  });
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        -FOLDING_KNIFE_SIZE.width / 2,
        FOLDING_KNIFE_SIZE.handle / 2,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: FOLDING_KNIFE_SIZE.width,
    length: FOLDING_KNIFE_SIZE.handle,
  });
  builder.affordance({
    id: "stud",
    kind: "button",
    rides: "blade",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        FOLDING_KNIFE_SIZE.width * 0.35,
        pivot - 0.012,
      ),
    ),
    extent: null,
  });
  builder.affordance({
    id: "point",
    kind: "socket",
    rides: "blade",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, pivot - FOLDING_KNIFE_SIZE.blade),
    ),
    extent: null,
  });
  return builder.build(FOLDING_KNIFE_SIZE.mass);
}
