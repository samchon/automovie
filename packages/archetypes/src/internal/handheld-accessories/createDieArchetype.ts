import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { contactsTabletopStack } from "./contactsTabletopStack";
import { AutoMovieArchetypeDie } from "../../props/AutoMovieArchetypeDie";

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
    AutoMovieEngineVector3.create(DIE.side, DIE.side, DIE.side),
    AutoMovieEngineVector3.create(0, DIE.side / 2, 0),
    { color: "#f2f0ea" },
  );
  contactsTabletopStack(builder, DIE.side, DIE.side);
  return builder.build(DIE.mass);
}

/**
 * A six-sided die: "Common dice are small cubes, most often 1.6 cm (0.63 in)
 * across" (English Wikipedia, Dice, read 2026-11-21). The mass is not read, so
 * it is a provisional estimate.
 */
const DIE: Readonly<AutoMovieArchetypeDie.IDie> = { side: 0.016, mass: 0.005 };
