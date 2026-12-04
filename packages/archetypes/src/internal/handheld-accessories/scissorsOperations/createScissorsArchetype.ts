import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeScissors } from "../../../props/AutoMovieArchetypeScissors";

/** A pair of scissors lying flat, its two blades on one pivot. */
export function createScissorsArchetype(
  params: AutoMovieArchetypeScissors.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeScissors.Affordance,
  AutoMovieArchetypeScissors.Dimension
> {
  const handle: number = SIZE.length - SIZE.blade;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeScissors.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "scissors",
      { length: "m", blade: "m", mass: "kg" },
      undefined,
    );
  draw.derive("length", SIZE.length);
  draw.derive("blade", SIZE.blade);
  draw.derive("mass", SIZE.mass);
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
    AutoMovieEngineVector3.create(0.012, 0.002, SIZE.blade),
    AutoMovieEngineVector3.create(0.004, -0.001, SIZE.blade / 2),
  );
  builder.box(
    "ring-finger",
    AutoMovieEngineVector3.create(SIZE.ring, 0.004, SIZE.ring),
    AutoMovieEngineVector3.create(0.012, -0.002, -handle + SIZE.ring / 2),
    { color: "#20262e" },
  );
  builder.box(
    "blade-upper",
    AutoMovieEngineVector3.create(0.012, 0.002, SIZE.blade),
    AutoMovieEngineVector3.create(-0.004, 0.001, SIZE.blade / 2),
  );
  builder.box(
    "ring-thumb",
    AutoMovieEngineVector3.create(SIZE.ring, 0.004, SIZE.ring),
    AutoMovieEngineVector3.create(-0.012, 0.002, -handle + SIZE.ring / 2),
    { color: "#20262e" },
  );
  builder.affordance({
    id: "pivot",
    kind: "hinge",
    extent: null,
    travel: SIZE.opening,
    parts: ["blade-upper", "ring-thumb"],
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
  });
  builder.affordance({
    id: "fingerRing",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0.012, -0.002, -handle + SIZE.ring / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: SIZE.ring,
    length: SIZE.ring,
  });
  builder.affordance({
    id: "thumbRing",
    kind: "handle",
    symmetry: "round",
    rides: "pivot",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-0.012, 0.002, -handle + SIZE.ring / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "precision",
    aperture: SIZE.ring,
    length: SIZE.ring,
  });
  builder.affordance({
    id: "cut",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, SIZE.blade / 2),
    ),
    extent: null,
  });
  builder.affordance({
    id: "tip",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, SIZE.blade),
    ),
    extent: null,
  });
  return builder.build(SIZE.mass);
}

/*
 * Household scissors of eight inches overall (8 × 0.0254 m), the blades about
 * the front half. No source is read: every size here, the rings' bore, the
 * blades' opening and the mass are provisional construction estimates.
 */
const SIZE: Readonly<AutoMovieArchetypeScissors.ISize> = {
  length: 8 * 0.0254,
  blade: 0.1,
  ring: 0.022,
  opening: 30,
  mass: 0.08,
};
