import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeScissors } from "../../props/tool/AutoMovieArchetypeScissors";
import { SCISSORS_SIZE } from "./SCISSORS_SIZE";

/** A pair of scissors lying flat, its two blades on one pivot. */
export function createScissorsArchetype(
  params: AutoMovieArchetypeScissors.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeScissors.Affordance,
  AutoMovieArchetypeScissors.Dimension
> {
  const handle: number = SCISSORS_SIZE.length - SCISSORS_SIZE.blade;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeScissors.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "scissors",
      { length: "m", blade: "m", mass: "kg" },
      undefined,
    );
  draw.derive("length", SCISSORS_SIZE.length);
  draw.derive("blade", SCISSORS_SIZE.blade);
  draw.derive("mass", SCISSORS_SIZE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeScissors.Affordance,
    AutoMovieArchetypeScissors.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "scissors",
    name: "scissors",
    material: "steel",
    draw,
  });
  builder.box(
    "blade-lower",
    AutoMovieCoreVector3.create(0.012, 0.002, SCISSORS_SIZE.blade),
    AutoMovieCoreVector3.create(0.004, -0.001, SCISSORS_SIZE.blade / 2),
  );
  builder.box(
    "ring-finger",
    AutoMovieCoreVector3.create(SCISSORS_SIZE.ring, 0.004, SCISSORS_SIZE.ring),
    AutoMovieCoreVector3.create(
      0.012,
      -0.002,
      -handle + SCISSORS_SIZE.ring / 2,
    ),
    { color: "#20262e" },
  );
  builder.box(
    "blade-upper",
    AutoMovieCoreVector3.create(0.012, 0.002, SCISSORS_SIZE.blade),
    AutoMovieCoreVector3.create(-0.004, 0.001, SCISSORS_SIZE.blade / 2),
  );
  builder.box(
    "ring-thumb",
    AutoMovieCoreVector3.create(SCISSORS_SIZE.ring, 0.004, SCISSORS_SIZE.ring),
    AutoMovieCoreVector3.create(
      -0.012,
      0.002,
      -handle + SCISSORS_SIZE.ring / 2,
    ),
    { color: "#20262e" },
  );
  builder.affordance({
    id: "pivot",
    kind: "hinge",
    extent: null,
    travel: SCISSORS_SIZE.opening,
    parts: ["blade-upper", "ring-thumb"],
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, 0, 0),
    ),
  });
  builder.affordance({
    id: "fingerRing",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(
        0.012,
        -0.002,
        -handle + SCISSORS_SIZE.ring / 2,
      ),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: SCISSORS_SIZE.ring,
    length: SCISSORS_SIZE.ring,
  });
  builder.affordance({
    id: "thumbRing",
    kind: "handle",
    symmetry: "round",
    rides: "pivot",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(
        -0.012,
        0.002,
        -handle + SCISSORS_SIZE.ring / 2,
      ),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: SCISSORS_SIZE.ring,
    length: SCISSORS_SIZE.ring,
  });
  builder.affordance({
    id: "cut",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, 0, SCISSORS_SIZE.blade / 2),
    ),
    extent: null,
  });
  builder.affordance({
    id: "tip",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, 0, SCISSORS_SIZE.blade),
    ),
    extent: null,
  });
  return builder.build(SCISSORS_SIZE.mass);
}
