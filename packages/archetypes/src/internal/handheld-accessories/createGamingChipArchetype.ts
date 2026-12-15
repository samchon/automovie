import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeGamingChip } from "../../props/equipment/AutoMovieArchetypeGamingChip";
import { GAMING_CHIP } from "./GAMING_CHIP";
import { contactsTabletopStack } from "./contactsTabletopStack";

/** Build one plastic chip lying flat in the XZ plane. */
export function createGamingChipArchetype(
  params: AutoMovieArchetypeGamingChip.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeGamingChip.Affordance,
  AutoMovieArchetypeGamingChip.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGamingChip.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "gamingChip",
      { diameter: "m", thickness: "m", mass: "kg" },
      undefined,
    );
  draw.derive("diameter", GAMING_CHIP.diameter);
  draw.derive("thickness", GAMING_CHIP.thickness);
  draw.derive("mass", GAMING_CHIP.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGamingChip.Affordance,
    AutoMovieArchetypeGamingChip.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "gamingChip",
    name: "gaming chip",
    material: "plastic",
    draw,
  });
  builder.rod(
    "chip",
    GAMING_CHIP.diameter / 2,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, GAMING_CHIP.thickness, 0),
    { color: "#2a6db2" },
  );
  contactsTabletopStack(builder, GAMING_CHIP.thickness, GAMING_CHIP.diameter);
  return builder.build(GAMING_CHIP.mass);
}
