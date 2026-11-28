import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSanitary } from "../AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeToilet } from "../AutoMovieArchetypeToilet";
import { SANITARY_BANDS } from "../constants/SANITARY_BANDS";
import { FixtureDraw } from "./FixtureDraw";
import { SanitaryConstruction } from "./SanitaryConstruction";

/*
 * A wall-backed toilet with a forward-facing seat and a lowering lid.
 *
 * The open lid moves on its existing hinge to the seat. The seat offer keeps
 * the recorded front edge at the drawn height. The fixture is centred on X,
 * with its back at Z = 0 and its front towards +Z.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createToilet(
  params: AutoMovieArchetypeToilet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeToilet.Affordance,
  AutoMovieArchetypeToilet.Dimension
> {
  return FixtureDraw.installed<
    AutoMovieArchetypeToilet.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "toilet",
    FixtureDraw.sanitary,
    SANITARY_BANDS.toilet,
    SANITARY_BANDS,
    params,
    seed,
    SanitaryConstruction.toilet,
  );
}
