import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { createCricketBatArchetype } from "./createCricketBatArchetype";
import { createFieldHockeyStickArchetype } from "./createFieldHockeyStickArchetype";
import { createIceHockeyStickArchetype } from "./createIceHockeyStickArchetype";
import { createLacrosseCrosseArchetype } from "./createLacrosseCrosseArchetype";

/** The canonical producer for each saved stick kind. */
export const STICK_PRODUCERS: Readonly<AutoMovieArchetypeStick.IProducers> = {
  iceHockey: createIceHockeyStickArchetype,
  fieldHockey: createFieldHockeyStickArchetype,
  lacrosse: createLacrosseCrosseArchetype,
  cricketBat: createCricketBatArchetype,
};
