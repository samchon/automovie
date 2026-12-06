import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { BUGLE_MARCHING_BRASS } from "./BUGLE_MARCHING_BRASS";
import type { MarchingConstructionBuilder } from "./MarchingConstructionBuilder";
import type { MarchingConstructionDrawn } from "./MarchingConstructionDrawn";
import { MARCHING_CONSTRUCTION_ESTIMATES } from "./MARCHING_CONSTRUCTION_ESTIMATES";

/**
 * A bugle lying on its side: two straight runs of tube along `X` joined at
 * both ends, the bell on the lower run's `+X` end and the mouthpiece on the
 * upper run's `-X` end.
 *
 * `grip` is the upper run's middle, where a hand holds it; `mouthpiece` the
 * mouthpiece's rim, a socket whose `+Y` points back out along `-X` toward the
 * lips.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function bugleMarchingConstruction(builder: MarchingConstructionBuilder, d: MarchingConstructionDrawn): void {
  const length: number = d.length!;
  const bell: number = d.bell! / 2;
  const r: number = MARCHING_CONSTRUCTION_ESTIMATES.tube / 2;
  const y: number = bell;
  const back: number = -length / 2;
  const front: number = length / 2 - MARCHING_CONSTRUCTION_ESTIMATES.flare;
  const lower: number = -bell;
  const upper: number = bell;
  builder.rod(
    "run-lower",
    r,
    AutoMovieEngineVector3.create(back, y, lower),
    AutoMovieEngineVector3.create(front, y, lower),
    {
      color: BUGLE_MARCHING_BRASS,
    },
  );
  builder.rod(
    "run-upper",
    r,
    AutoMovieEngineVector3.create(back, y, upper),
    AutoMovieEngineVector3.create(front, y, upper),
    {
      color: BUGLE_MARCHING_BRASS,
    },
  );
  for (const [id, x] of [
    ["bend-back", back],
    ["bend-front", front],
  ] as const)
    builder.rod(
      id,
      r,
      AutoMovieEngineVector3.create(x, y, lower),
      AutoMovieEngineVector3.create(x, y, upper),
      // Round ends close each elbow over the runs' ends; flat ends stop on the
      // runs' axes and leave the outer quarter of each joint open.
      { color: BUGLE_MARCHING_BRASS, round: true },
    );
  builder.rod(
    "bell",
    bell,
    AutoMovieEngineVector3.create(front, y, lower),
    AutoMovieEngineVector3.create(length / 2, y, lower),
    {
      color: BUGLE_MARCHING_BRASS,
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create((back + front) / 2, y, upper),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
  });
  builder.affordance({
    id: "mouthpiece",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(back - r, y, upper),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
}
