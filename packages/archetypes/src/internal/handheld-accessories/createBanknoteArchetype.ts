import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBanknote } from "../../props/equipment/AutoMovieArchetypeBanknote";
import { BANKNOTE } from "./BANKNOTE";
import { contactsTabletopStack } from "./contactsTabletopStack";

/** One banknote lying flat. */
export function createBanknoteArchetype(
  params: AutoMovieArchetypeBanknote.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeBanknote.Affordance,
  AutoMovieArchetypeBanknote.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBanknote.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "banknote",
      { length: "m", width: "m", thickness: "m", mass: "kg" },
      undefined,
    );
  draw.derive("length", BANKNOTE.length);
  draw.derive("width", BANKNOTE.width);
  draw.derive("thickness", BANKNOTE.thickness);
  draw.derive("mass", BANKNOTE.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBanknote.Affordance,
    AutoMovieArchetypeBanknote.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "banknote",
    name: "banknote",
    material: "paper",
    draw,
  });
  builder.box(
    "note",
    AutoMovieCoreVector3.create(
      BANKNOTE.length,
      BANKNOTE.thickness,
      BANKNOTE.width,
    ),
    AutoMovieCoreVector3.create(0, BANKNOTE.thickness / 2, 0),
    { color: "#7f9b72" },
  );
  contactsTabletopStack(builder, BANKNOTE.thickness, BANKNOTE.thickness);
  return builder.build(BANKNOTE.mass);
}
