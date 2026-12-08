import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeChopsticks } from "../../props/AutoMovieArchetypeChopsticks";
import { CHOPSTICKS_SIZE } from "./CHOPSTICKS_SIZE";

/** Build two equal wooden sticks around the fixed lower stick's `+Z` axis. */
export function createChopsticksArchetype(
  params: AutoMovieArchetypeChopsticks.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeChopsticks.Affordance,
  AutoMovieArchetypeChopsticks.Dimension
> {
  const r: number = CHOPSTICKS_SIZE.diameter / 2;
  const fulcrum: number = CHOPSTICKS_SIZE.length / 3;
  const angle: number = (CHOPSTICKS_SIZE.spread * Math.PI) / 360;
  const openAxis: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.sin(angle),
    Math.cos(angle),
  );
  // Put the closed contact at the end of both rounded collider stems.
  const tip: number = CHOPSTICKS_SIZE.length - r;
  const reach: number = tip - fulcrum;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    CHOPSTICKS_SIZE.diameter,
    reach * openAxis.y,
    tip - reach * openAxis.z,
  );
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChopsticks.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "chopsticks",
      { length: "m", diameter: "m", mass: "kg" },
      undefined,
    );
  draw.derive("length", CHOPSTICKS_SIZE.length);
  draw.derive("diameter", CHOPSTICKS_SIZE.diameter);
  draw.derive("mass", CHOPSTICKS_SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeChopsticks.Affordance,
    AutoMovieArchetypeChopsticks.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "chopsticks",
    name: "chopsticks",
    material: "wood",
    draw,
  });
  builder.rod(
    "lower",
    r,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, 0, CHOPSTICKS_SIZE.length),
    {
      color: "#a0743c",
    },
  );
  builder.rod(
    "upper",
    r,
    AutoMovieEngineVector3.addScaled(pivot, openAxis, -fulcrum),
    AutoMovieEngineVector3.addScaled(
      pivot,
      openAxis,
      CHOPSTICKS_SIZE.length - fulcrum,
    ),
    { color: "#a0743c" },
  );
  builder.affordance({
    id: "pinch",
    kind: "hinge",
    extent: null,
    travel: CHOPSTICKS_SIZE.spread,
    parts: ["upper"],
    frame: AutoMovieArchetypeFrame.facing(
      pivot,
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
  });
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, r, fulcrum),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: 3 * CHOPSTICKS_SIZE.diameter,
    length: 0.06,
  });
  builder.affordance({
    id: "tips",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(r, 0, tip),
    ),
    extent: null,
  });
  return builder.build(CHOPSTICKS_SIZE.mass);
}
