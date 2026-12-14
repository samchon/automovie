import { AutoMovieCoreMath } from "@automovie/core";

import type { AutoMovieHumanMoundLaw } from "../../../generation/AutoMovieHumanMoundLaw";
import { HUMAN_MOUND_LAW_BASE_EXPONENT } from "./HUMAN_MOUND_LAW_BASE_EXPONENT";
import { humanMoundLawProjection } from "./humanMoundLawProjection";
import { humanMoundLawVolume } from "./humanMoundLawVolume";

/**
 * The mound of a volume: a prior mound's base grown or shrunk by the volume ratio to the power `BASE_EXPONENT`, each base radius
 * held at its bound where it reaches one, and the projection that then holds the volume.
 *
 * @param target The person's mound volume, mm^3.
 * @param prior A mound of the same form at another volume: the shape prior.
 * @param bounds The largest each base radius may be, mm, from the person's measures; absent members are unbounded.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The base's growth is the published split (the module's comment): a radius is the prior's times `(V / V0)^BASE_EXPONENT`; a bound is the measure's own; the projection is the formula's inverse on that base, which keeps the volume exact and puts the rest of a volume's change into projection, as the tables show.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One ratio, three bounded radii, one inverse.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No radius is fitted to a person; the exponent is a named constant with its source and its provisional mark; a nonpositive bound is refused.
 * @evidence contracts/development/common.md#meaningful-documentation States units, what the prior is and what an absent bound means.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work and one inverse.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure law coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanMoundLawMound(target: number, prior: AutoMovieHumanMoundLaw.IMound, bounds: Partial<AutoMovieHumanMoundLaw.IRadii> = {}): AutoMovieHumanMoundLaw.IMound {
  const ratio: number = AutoMovieCoreMath.pow(
    target / humanMoundLawVolume(prior),
    HUMAN_MOUND_LAW_BASE_EXPONENT,
  );
  function bounded(name: keyof AutoMovieHumanMoundLaw.IRadii): number {
    const bound: number | undefined = bounds[name];
    if (bound !== undefined && bound <= 0) throw new Error("mound law: the " + name + " bound must be positive");
    return bound === undefined
      ? prior.radii[name] * ratio
      : Math.min(bound, prior.radii[name] * ratio);
  }
  const radii: AutoMovieHumanMoundLaw.IRadii = {
    medial: bounded("medial"),
    lateral: bounded("lateral"),
    inferior: bounded("inferior"),
  };
  return { radii, projection: humanMoundLawProjection(target, radii) };
}
