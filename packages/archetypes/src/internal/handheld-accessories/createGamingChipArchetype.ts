import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { contactsTabletopStack } from "./contactsTabletopStack";
import { AutoMovieArchetypeGamingChip } from "../../props/AutoMovieArchetypeGamingChip";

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
  draw.derive("diameter", CHIP.diameter);
  draw.derive("thickness", CHIP.thickness);
  draw.derive("mass", CHIP.mass);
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
    CHIP.diameter / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, CHIP.thickness, 0),
    { color: "#2a6db2" },
  );
  contactsTabletopStack(builder, CHIP.thickness, CHIP.diameter);
  return builder.build(CHIP.mass);
}

/**
 * A casino gaming chip: "The chips used in United States casinos typically
 * weigh about 10 grams" (English Wikipedia, Casino token, read 2026-11-21). No
 * read source gave the diameter or thickness, so the common 39 mm by 3.3 mm are
 * provisional estimates.
 */
const CHIP: Readonly<AutoMovieArchetypeGamingChip.IChip> = {
  diameter: 0.039,
  thickness: 0.0033,
  mass: 0.01,
};
