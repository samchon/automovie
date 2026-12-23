import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypeMicrophone.Dimension;

/** A measure between zero and another one, neither included. */
const within = (
  maximum: Dimension,
  source: string,
  unit: "m" | "kg" = "m",
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  unit,
  minimum: 0,
  maximum,
  open: "both",
  source,
});

/** Geometric limits of the desk stand's authored dimensions. */
export const DESK_STAND_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  baseDiameter: authoredLimit("m", "Diameter of the weighted base."),
  topDiameter: within(
    "baseDiameter",
    "The base narrows from its foot to its flat top.",
  ),
  baseHeight: authoredLimit("m", "Height of the base with its rubber."),
  baseMass: within("mass", "The weighted base is a part of the whole.", "kg"),
  rubberThickness: within(
    "baseHeight",
    "Thickness of the rubber underside beneath the base.",
  ),
  neckReach: authoredLimit("m", "Forward reach of the gooseneck's arc."),
  neckRise: authoredLimit("m", "Rise of the gooseneck's arc above the base."),
  neckDiameter: within(
    "capsuleDiameter",
    "The gooseneck is thinner than the capsule.",
  ),
  capsuleLength: authoredLimit("m", "Length of the microphone capsule body."),
  capsuleDiameter: within(
    "grilleDiameter",
    "The capsule body is narrower than its grille.",
  ),
  grilleDiameter: authoredLimit("m", "Diameter of the grille."),
  grilleLength: authoredLimit(
    "m",
    "Length of the grille along the capsule axis.",
  ),
  muteDiameter: authoredLimit("m", "Diameter of the mute button."),
  muteHeight: authoredLimit(
    "m",
    "How far the mute button stands out of the base's top.",
  ),
  muteReach: authoredLimit(
    "m",
    "How far the mute button's middle stands in front of the gooseneck's.",
  ),
  muteTravel: within(
    "muteHeight",
    "The pressed mute button does not sink below the base's top.",
  ),
  mass: authoredLimit("kg", "Mass of the complete desk stand microphone."),
};
