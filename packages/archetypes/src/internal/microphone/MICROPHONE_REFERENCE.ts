import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { DESK_STAND_REFERENCE } from "./DESK_STAND_REFERENCE";
import { LAVALIER_REFERENCE } from "./LAVALIER_REFERENCE";

/**
 * One layout of each microphone kind, in metres and kilograms. The sizes are
 * estimates that an author can state over.
 */
export const MICROPHONE_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeMicrophone.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeMicrophone.Dimension, number>>>
  >
> = {
  handheld: {},
  boomStand: {},
  straightStand: {},
  lavalier: LAVALIER_REFERENCE,
  deskStand: DESK_STAND_REFERENCE,
};
