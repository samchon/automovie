import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeViolin } from "../AutoMovieArchetypeViolin";
import { InstrumentBuild } from "./InstrumentBuild";
import { StringedConstruction } from "./StringedConstruction";

/*
 * A violin with four bowed-string contacts and a neck grasp.
 *
 * The violin lies on its back with the neck along +X and string1 on its -Z
 * edge. The bow is made separately with AutoMovieArchetypeInstrument.createViolinBow.
 * Parameter params: The optional identifier and dimensions fixed within their
 * recorded bands.
 * Parameter seed: The seed for free dimensions. The band midpoints apply without a
 * seed.
 * Returns: The model with its named contacts in its local frame.
 * When a supplied dimension or choice
 * cannot be realized.
 */
export function createViolin(
  params: AutoMovieArchetypeViolin.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeViolin.Affordance,
  AutoMovieArchetypeViolin.Dimension
> {
  return InstrumentBuild.create<AutoMovieArchetypeViolin.Affordance>(
    "violin",
    "violin",
    params,
    seed,
    StringedConstruction.violin,
  );
}
