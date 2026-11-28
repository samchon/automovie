import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSanitary } from "../AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeWashbasin } from "../AutoMovieArchetypeWashbasin";
import { SANITARY_BANDS } from "../constants/SANITARY_BANDS";
import { FixtureDraw } from "./FixtureDraw";
import { SanitaryConstruction } from "./SanitaryConstruction";

/*
 * A wall-backed washbasin with a rim, tap lever and spout contact.
 *
 * The mixer tap and lift retain their shared lever and parented articulation in
 * `SanitaryConstruction.washbasin`. The fixture is centred on X, with its back
 * at Z = 0 and its front towards +Z.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createWashbasin(
  params: AutoMovieArchetypeWashbasin.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWashbasin.Affordance,
  AutoMovieArchetypeWashbasin.Dimension
> {
  return FixtureDraw.installed<
    AutoMovieArchetypeWashbasin.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "washbasin",
    FixtureDraw.sanitary,
    SANITARY_BANDS.washbasin,
    SANITARY_BANDS,
    params,
    seed,
    SanitaryConstruction.washbasin,
  );
}
