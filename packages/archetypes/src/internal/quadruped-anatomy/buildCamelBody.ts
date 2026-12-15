import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { CAMEL_BODY_CONSTRUCTION } from "./CAMEL_BODY_CONSTRUCTION";
import { CAMEL_COHORTS_DEFAULT } from "./CAMEL_COHORTS_DEFAULT";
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
 * withers mean are not supplied. Dividing those lengths by Diop's height is an
 * explicitly provisional cross-cohort normalization. Table 5 standing internal
 * joint angles do not determine absolute bar pitches or passive ROM; this
 * profile keeps its authored standing controls separate.
 *
 * The five morphotype means in Diop Table II retain their complete body vector.
 * Egyptian limb controls keep the existing ratios to the 1.847 m pooled
 * reference, uniformly scaled to the selected height as provisional
 * construction. They are not new measurements of that morphotype's limbs.
 * @param withersHeight Admitted instance height in metres; only undefined
 * defaults to the selected reference, while null is invalid.
 * @param cohort Whole pooled or classified adult-female reference; pooled by
 * default.
 * @returns Fresh coarse body controls; the producer owns the separate hump and
 * tack.
 * @throws {RangeError} For a nonpositive instance height.
 */
export function buildCamelBody(
  withersHeight?: number,
  cohort: CamelCohortsName = CAMEL_COHORTS_DEFAULT,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const m: Readonly<ICamelCohortsMeasures> = CAMEL_COHORTS_MEASURES[cohort];
  const scale: number =
    m.withers / CAMEL_COHORTS_MEASURES[CAMEL_COHORTS_DEFAULT].withers;
  return buildQuadrupedBodyProfile({
    measures: {
      withers: m.withers,
      girth: m.girth,
      body: m.body,
      neck: m.neck,
      neckRadius: m.neckGirth / (2 * Math.PI),
      head: m.head,
      headDiameter: m.headBreadth,
      tail: CAMEL_BODY_CONSTRUCTION.tailLength * m.withers,
    },
    fore: [
      CAMEL_LIMB_SEGMENTS.fore[0] * scale,
      CAMEL_LIMB_SEGMENTS.fore[1] * scale,
      CAMEL_LIMB_SEGMENTS.fore[2] * scale,
      CAMEL_LIMB_SEGMENTS.fore[3] * scale,
    ],
    hind: [
      CAMEL_LIMB_SEGMENTS.hind[0] * scale,
      CAMEL_LIMB_SEGMENTS.hind[1] * scale,
      CAMEL_LIMB_SEGMENTS.hind[2] * scale,
      CAMEL_LIMB_SEGMENTS.hind[3] * scale,
    ],
    construction: CAMEL_BODY_CONSTRUCTION,
    withersHeight: withersHeight === undefined ? m.withers : withersHeight,
    colors: { coat: "#aa7951", tail: "#664830" },
  });
}
