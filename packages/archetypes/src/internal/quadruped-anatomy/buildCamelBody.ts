import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedBodyProfile } from "./QuadrupedBodyProfile";
import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";
import { CAMEL_COHORTS_DEFAULT } from "./CAMEL_COHORTS_DEFAULT";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import type { CamelCohortsName } from "./CamelCohortsName";
import type { ICamelCohortsMeasures } from "./ICamelCohortsMeasures";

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
 * Parameter withersHeight: Admitted instance height in metres; only undefined
 * defaults to the selected reference, while null is invalid.
 * Parameter cohort: Whole pooled or classified adult-female reference; pooled by
 * default.
 * Returns: Fresh coarse body controls; the producer owns the separate hump and
 * tack.
 * For a nonpositive instance height.
 */
export function buildCamelBody(
  withersHeight?: number,
  cohort: CamelCohortsName = CAMEL_COHORTS_DEFAULT,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const m: Readonly<ICamelCohortsMeasures> | undefined =
    CAMEL_COHORTS_MEASURES[cohort];
  if (m === undefined)
    throw new RangeError(`Unknown dromedary reference ${cohort}`);
  const scale: number =
    m.withers / CAMEL_COHORTS_MEASURES[CAMEL_COHORTS_DEFAULT].withers;
  return QuadrupedBodyProfile({
    measures: {
      withers: m.withers,
      girth: m.girth,
      body: m.body,
      neck: m.neck,
      neckRadius: m.neckGirth / (2 * Math.PI),
      head: m.head,
      headDiameter: m.headBreadth,
      tail: CONSTRUCTION.tailLength * m.withers,
    },
    fore: [
      SEGMENTS.fore[0] * scale,
      SEGMENTS.fore[1] * scale,
      SEGMENTS.fore[2] * scale,
      SEGMENTS.fore[3] * scale,
    ],
    hind: [
      SEGMENTS.hind[0] * scale,
      SEGMENTS.hind[1] * scale,
      SEGMENTS.hind[2] * scale,
      SEGMENTS.hind[3] * scale,
    ],
    construction: CONSTRUCTION,
    withersHeight: withersHeight === undefined ? m.withers : withersHeight,
    colors: { coat: "#aa7951", tail: "#664830" },
  });
}

/**
 * Mostafa/Khalil 2018 Table3, normal external conformation means in metres; no
 * paired height.
 */
const SEGMENTS: Readonly<ICamelLimbSegments> = {
  fore: [0.3863, 0.5229, 0.2779, 0.1523],
  hind: [0.4534, 0.4683, 0.4192, 0.1337],
};

interface ICamelLimbSegments {
  /**
   * Shoulder-elbow, elbow-carpus, carpus-fetlock and reported fore digit.
   */
  fore: readonly [number, number, number, number];

  /**
   * Hip-stifle, stifle-tarsal, tarsal-fetlock and reported hind digit.
   */
  hind: readonly [number, number, number, number];
}

/**
 * Authored rigid-bar interpretation. None of these directions is a measured
 * joint angle.
 */
const CONSTRUCTION: Readonly<ICamelConstruction> = {
  withersRadius: 0.055,
  pelvisRun: 0.15,
  neckRootDrop: 0.12,
  neckPitch: 55,
  headPitch: 20,
  tailLength: 0.3,
  tailPitch: 75,
  tailRadius: 0.009,
  tailDock: 0.5,
  inset: 0.2,
  forePitch: [-15, 10, 0, 0],
  hindPitch: [22, -20, 0, 0],
  barRadii: [0.045, 0.026, 0.018, 0.023],
};

interface ICamelConstruction extends IQuadrupedBodyProfileConstruction {
  /**
   * Unknown tail's authored length / withers height.
   */
  tailLength: number;
}
