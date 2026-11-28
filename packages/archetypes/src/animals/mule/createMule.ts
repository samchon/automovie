import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeEquine } from "../AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeMule } from "../AutoMovieArchetypeMule";
import "../equine/EquineEarProfiles";
import "../equine/HORSE_BANDS";
import "../horse/createHorse";
import { MuleRecipe } from "../internal/MuleRecipe";

/*
 * A mule with its tack: the horse's build (`AutoMovieArchetypeEquine.equid`) at
 * a mule's size, under a riding saddle, in a driving harness or under a pack
 * saddle, with the horse's contacts.
 *
 * The mule is given or drawn whole by sex
 * (`AutoMovieArchetypeDrawSession.model`, its figures `MEASURES`): the mean
 * female or male of 94 weighed working mules (Velásquez Mosquera et al. 2020),
 * its height at the withers, heart girth and weighed mass all that sex's, so a
 * mule is one sex's body, never a blend. Its bones are the horse's fractions of
 * the height, provisional: no study measures a mule's segments. It rides the
 * horse's measured gaits scaled to its height (`createQuadruped.SPECIES`). The
 * added ear plates transfer a separate same-sex Araucan donor's paired
 * ear-length/breadth/height means, as EquineEarProfiles
 * documents. Their thickness and diagonal neutral pose are authored rectangular
 * proxies, not anatomy.
 * Parameter params: The sex, the tack and any dimension the author fixes.
 * Parameter seed: The seed that draws the sex and every dimension left free inside
 * its band; absent, the female, and each dimension the middle of its band.
 * Returns: The mule.
 * For a fixed dimension outside its band (the height is the sex's own, so
 * fixing it is refused).
 */
export function createMule(
  params: AutoMovieArchetypeMule.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
      MuleRecipe.ARCHETYPE,
      AutoMovieArchetypeEquine.UNITS,
      seed,
      params,
    );
  const sex: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeMule.Sex,
    AutoMovieArchetypeEquine.Dimension
  > = draw.model<AutoMovieArchetypeMule.Sex>(
    "sex",
    params.sex,
    MuleRecipe.MEASURES,
  );
  return AutoMovieArchetypeEquine.equid(
    MuleRecipe.profile(sex.figures, sex.name!),
    params,
    draw,
  );
}
