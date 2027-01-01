import type { AutoMovieArchetypeIceHockeyStick } from "../../../templates/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { ICE_HOCKEY_STICK_SOURCE } from "./ICE_HOCKEY_STICK_SOURCE";

export const ICE_HOCKEY_STICK_BANDS: Readonly<Partial<Record<AutoMovieArchetypeIceHockeyStick.Dimension, IAutoMovieModelBand>>> = {
  head: AutoMovieArchetypeDraw.band("m", 0.05, 0.076, ICE_HOCKEY_STICK_SOURCE),
};
