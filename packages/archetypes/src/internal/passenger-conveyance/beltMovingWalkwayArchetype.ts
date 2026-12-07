import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeMovingWalkway } from "../../architecture/AutoMovieArchetypeMovingWalkway";

import { MOVING_WALKWAY_PLATE } from "./MOVING_WALKWAY_PLATE";

/**
 * The moving pallet band as its own rigid model, the size of the walkway's
 * band, whose `band` surface lies at the same local point as the walkway's, so
 * at rest the two coincide.
 */
export function beltMovingWalkwayArchetype(
  walkway: Pick<AutoMovieArchetype<AutoMovieArchetypeMovingWalkway.Affordance, AutoMovieArchetypeMovingWalkway.Dimension>, "dimensions">,
): AutoMovieArchetype<"band", AutoMovieArchetypeMovingWalkway.BeltDimension> {
  const length: number = walkway.dimensions.length!;
  const width: number = walkway.dimensions.width!;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMovingWalkway.BeltDimension> =
    new AutoMovieArchetypeDrawSession(
      "walkwayBelt",
      { width: "m", length: "m", mass: "kg" },
      undefined,
      {},
    );
  draw.derive("width", width);
  draw.derive("length", length);
  // 40 kg a metre of band: a provisional construction estimate.
  const mass: number = draw.derive("mass", 40 * length);
  const builder: AutoMovieArchetypeBuilder<"band", AutoMovieArchetypeMovingWalkway.BeltDimension> =
    new AutoMovieArchetypeBuilder({
      name: "walkway belt",
      material: "aluminium",
      draw,
    });
  builder.box(
    "band",
    AutoMovieEngineVector3.create(width, MOVING_WALKWAY_PLATE, length),
    AutoMovieEngineVector3.create(0, -MOVING_WALKWAY_PLATE / 2, length / 2),
    { color: "#3a3f46" },
  );
  builder.affordance({
    id: "band",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, length / 2),
    ),
    extent: null,
    width,
    depth: length,
  });
  return builder.build(mass);
}
