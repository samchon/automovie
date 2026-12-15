import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeDie } from "../../props/equipment/AutoMovieArchetypeDie";
import { DIE } from "./DIE";
import { contactsTabletopStack } from "./contactsTabletopStack";

/** Build a six-sided plastic die resting on its lower face at Y zero. */
export function createDieArchetype(
  params: AutoMovieArchetypeDie.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeDie.Affordance,
  AutoMovieArchetypeDie.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDie.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "die",
      { side: "m", mass: "kg" },
      undefined,
    );
  draw.derive("side", DIE.side);
  draw.derive("mass", DIE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeDie.Affordance,
    AutoMovieArchetypeDie.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "die",
    name: "die",
    material: "plastic",
    draw,
  });
  builder.box(
    "cube",
    AutoMovieCoreVector3.create(DIE.side, DIE.side, DIE.side),
    AutoMovieCoreVector3.create(0, DIE.side / 2, 0),
    { color: "#f2f0ea" },
  );
  contactsTabletopStack(builder, DIE.side, DIE.side);
  return builder.build(DIE.mass);
}
