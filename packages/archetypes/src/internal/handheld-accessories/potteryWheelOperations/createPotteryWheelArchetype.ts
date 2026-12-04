import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypePotteryWheel } from "../../../props/AutoMovieArchetypePotteryWheel";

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
  draw.derive("height", SIZE.height);
  draw.derive("clay", SIZE.clay);
  draw.derive("rise", SIZE.rise);
  draw.derive("mass", SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePotteryWheel.Affordance,
    AutoMovieArchetypePotteryWheel.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "potteryWheel",
    name: "potter's wheel",
    material: "steel",
    draw,
  });
  const top: number = SIZE.height;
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
    SIZE.head / 2,
    AutoMovieEngineVector3.create(0, top - 0.03, 0),
    AutoMovieEngineVector3.create(0, top, 0),
    {
      color: "#8a8f94",
    },
  );
  builder.rod(
    "lump",
    SIZE.clay,
    AutoMovieEngineVector3.create(0, top, 0),
    AutoMovieEngineVector3.create(0, top + 0.03, 0),
    {
      color: "#9c6b4a",
    },
  );
  builder.rod(
    "wall",
    SIZE.clay,
    AutoMovieEngineVector3.create(0, top + 0.03, 0),
    AutoMovieEngineVector3.create(0, top + SIZE.start, 0),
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
    travel: SIZE.rise,
    parts: ["wall"],
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top + SIZE.start, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
  });
  builder.affordance({
    id: "outside",
    kind: "socket",
    rides: "raise",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top + SIZE.start, SIZE.clay),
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
        top + SIZE.start,
        SIZE.clay - SIZE.wall,
      ),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(SIZE.mass);
}

/*
 * A potter's wheel with a centred clay form. No source is read: the head's
 * height and diameter, the clay's size, how far its wall rises and the mass are
 * provisional construction estimates of a seated studio wheel.
 */
const SIZE: Readonly<AutoMovieArchetypePotteryWheel.ISize> = {
  height: 0.45,
  head: 0.3,
  clay: 0.06,
  wall: 0.008,
  start: 0.08,
  rise: 0.1,
  mass: 40,
};
