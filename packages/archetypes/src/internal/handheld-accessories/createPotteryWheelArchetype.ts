import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypePotteryWheel } from "../../props/AutoMovieArchetypePotteryWheel";
import { POTTERY_WHEEL_SIZE } from "./POTTERY_WHEEL_SIZE";

/**
 * A potter's wheel: a wheel head turning on a stand, with a form of clay thrown
 * on it whose wall rises as the hands draw it up.
 */
export function createPotteryWheelArchetype(
  params: AutoMovieArchetypePotteryWheel.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypePotteryWheel.Affordance,
  AutoMovieArchetypePotteryWheel.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePotteryWheel.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "potteryWheel",
      { height: "m", clay: "m", rise: "m", mass: "kg" },
      undefined,
    );
  draw.derive("height", POTTERY_WHEEL_SIZE.height);
  draw.derive("clay", POTTERY_WHEEL_SIZE.clay);
  draw.derive("rise", POTTERY_WHEEL_SIZE.rise);
  draw.derive("mass", POTTERY_WHEEL_SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePotteryWheel.Affordance,
    AutoMovieArchetypePotteryWheel.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "potteryWheel",
    name: "potter's wheel",
    material: "steel",
    draw,
  });
  const top: number = POTTERY_WHEEL_SIZE.height;
  // A column under the head, so a seated potter's legs straddle it.
  builder.rod(
    "stand",
    0.06,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, top - 0.03, 0),
    {
      color: "#5b6168",
    },
  );
  builder.rod(
    "head",
    POTTERY_WHEEL_SIZE.head / 2,
    AutoMovieEngineVector3.create(0, top - 0.03, 0),
    AutoMovieEngineVector3.create(0, top, 0),
    {
      color: "#8a8f94",
    },
  );
  builder.rod(
    "lump",
    POTTERY_WHEEL_SIZE.clay,
    AutoMovieEngineVector3.create(0, top, 0),
    AutoMovieEngineVector3.create(0, top + 0.03, 0),
    {
      color: "#9c6b4a",
    },
  );
  builder.rod(
    "wall",
    POTTERY_WHEEL_SIZE.clay,
    AutoMovieEngineVector3.create(0, top + 0.03, 0),
    AutoMovieEngineVector3.create(0, top + POTTERY_WHEEL_SIZE.start, 0),
    {
      color: "#9c6b4a",
    },
  );
  builder.affordance({
    id: "head",
    kind: "crank",
    extent: null,
    parts: ["head"],
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, 0),
    ),
  });
  builder.affordance({
    id: "raise",
    kind: "slider",
    extent: null,
    travel: POTTERY_WHEEL_SIZE.rise,
    parts: ["wall"],
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top + POTTERY_WHEEL_SIZE.start, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
  });
  builder.affordance({
    id: "outside",
    kind: "socket",
    rides: "raise",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        top + POTTERY_WHEEL_SIZE.start,
        POTTERY_WHEEL_SIZE.clay,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "inside",
    kind: "socket",
    rides: "raise",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        top + POTTERY_WHEEL_SIZE.start,
        POTTERY_WHEEL_SIZE.clay - POTTERY_WHEEL_SIZE.wall,
      ),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(POTTERY_WHEEL_SIZE.mass);
}
