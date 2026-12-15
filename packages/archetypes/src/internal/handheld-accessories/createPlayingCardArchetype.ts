import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypePlayingCard } from "../../props/equipment/AutoMovieArchetypePlayingCard";
import { PLAYING_CARD } from "./PLAYING_CARD";
import { contactsTabletopStack } from "./contactsTabletopStack";

/** Build one face-down paper card in the XZ plane with its long edge along Z. */
export function createPlayingCardArchetype(
  params: AutoMovieArchetypePlayingCard.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypePlayingCard.Affordance,
  AutoMovieArchetypePlayingCard.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePlayingCard.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "playingCard",
      { width: "m", length: "m", thickness: "m", mass: "kg" },
      undefined,
    );
  draw.derive("width", PLAYING_CARD.width);
  draw.derive("length", PLAYING_CARD.length);
  draw.derive("thickness", PLAYING_CARD.thickness);
  draw.derive("mass", PLAYING_CARD.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePlayingCard.Affordance,
    AutoMovieArchetypePlayingCard.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "playingCard",
    name: "playing card",
    material: "paper",
    draw,
  });
  builder.box(
    "card",
    AutoMovieCoreVector3.create(
      PLAYING_CARD.width,
      PLAYING_CARD.thickness,
      PLAYING_CARD.length,
    ),
    AutoMovieCoreVector3.create(0, PLAYING_CARD.thickness / 2, 0),
    { color: "#b22a2a" },
  );
  contactsTabletopStack(
    builder,
    PLAYING_CARD.thickness,
    PLAYING_CARD.thickness,
  );
  return builder.build(PLAYING_CARD.mass);
}
