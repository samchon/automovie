import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { quantity } from "../authored-measures/quantity";
import { CAMEL_BODY_CONSTRUCTION } from "./CAMEL_BODY_CONSTRUCTION";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_LIMB_SEGMENTS } from "./CAMEL_LIMB_SEGMENTS";
import type { CamelCohortsName } from "./CamelCohortsName";
import type { ICamelCohortsMeasures } from "./ICamelCohortsMeasures";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";

/**
 * A coarse dromedary body from explicit body and limb reference cohorts.
 *
 * Diop et al. 2020, REMVT 73:247-254, measured 131 Mauritanian adult females
 * aged about 7-15 years (https://doi.org/10.19182/remvt.31948). Neck length is
 * larynx to brisket attachment, head length is occipital crest to nose, head
 * breadth is a tape path between ears via the crest, and chest girth excludes
 * the hump. Mapping those surface measures to circular bars is a declared
 * coarse interpretation, not recovered camel anatomy.
 *
 * Mostafa and Khalil 2018 Tables 2-3 supply separate Egyptian external limb
 * controls (https://doi.org/10.5958/2277-8934.2018.00022.X). Their overall
 * sample had 208 camels, 159 males and 49 females; the normal-subgroup size and
 * withers mean are not supplied. Keep their absolute external lengths, without
 * assuming a relationship to height across these populations.
 * @param cohort The pooled reference or one whole morphotype.
 */
export function buildCamelBody(
  cohort: CamelCohortsName,
): AutoMovieArchetypeQuadrupedBody.IPitchedBody {
  const m: Readonly<ICamelCohortsMeasures> = CAMEL_COHORTS_MEASURES[cohort];
  return buildQuadrupedBodyProfile({
    measures: {
      withers: m.withers,
      body: m.body,
      neck: m.neck,
      neckRadius: quantity("neckRadius"),
      head: m.head,
      headRadius: 0.5 * m.headBreadth,
      tail: CAMEL_BODY_CONSTRUCTION.tailLength * m.withers,
    },
    fore: CAMEL_LIMB_SEGMENTS.fore,
    hind: CAMEL_LIMB_SEGMENTS.hind,
    construction: CAMEL_BODY_CONSTRUCTION,
    colors: { coat: "#aa7951", tail: "#664830" },
  });
}
