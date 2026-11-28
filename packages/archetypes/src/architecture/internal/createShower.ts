import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSanitary } from "../AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeShower } from "../AutoMovieArchetypeShower";
import { SANITARY_BANDS } from "../constants/SANITARY_BANDS";
import { FixtureDraw } from "./FixtureDraw";
import { SanitaryConstruction } from "./SanitaryConstruction";

/*
 * A front-entry transfer shower with a threshold, floor, wall seat and opposite
 * valve.
 *
 * The threshold, tray and seat retain their original support and the valve
 * retains its location on the opposite wall. The fixture is centred on X, with
 * its back at Z = 0 and its front towards +Z.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createShower(
  params: AutoMovieArchetypeShower.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShower.Affordance,
  AutoMovieArchetypeShower.Dimension
> {
  return FixtureDraw.installed<
    AutoMovieArchetypeShower.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "transfer shower",
    FixtureDraw.sanitary,
    SANITARY_BANDS.shower,
    SANITARY_BANDS,
    params,
    seed,
    SanitaryConstruction.shower,
  );
}
