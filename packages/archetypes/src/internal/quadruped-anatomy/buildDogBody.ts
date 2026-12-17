import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_CROUP_DEPTHS } from "./DOG_CROUP_DEPTHS";
import { DOG_LIMB_SCALES } from "./DOG_LIMB_SCALES";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import { DOG_TAIL_DOCKS } from "./DOG_TAIL_DOCKS";
import type { DogCohort } from "./DogCohort";
import type { IDogBodyMeasures } from "./IDogBodyMeasures";
import type { IDogSkeletonSites } from "./IDogSkeletonSites";
import type { IQuadrupedProportionsSection } from "./IQuadrupedProportionsSection";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

/**
 * A coarse Husky from one whole cohort's mean measures.
 *
 * Huson, Srikanth and Ellis 2025, Genes 16:1355, Table 1 provides the separate
 * pet, show and sled cohorts' external measures, not skeletal lengths. The
 * dm_control dog supplies the joint sites and the limbs' segments, each limb
 * scaled so that it reaches its cohort's shoulder or hip height.
 * @param cohort The complete measured cohort, never a blend of its traits.
 */
export function buildDogBody(
  cohort: DogCohort,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const m: Readonly<IDogBodyMeasures> = DOG_BODY_MEASURES[cohort];
  const s: Readonly<IDogSkeletonSites> = DOG_SKELETON_SITES;
  const h: number = m.withers;
  const radius: number = m.foreCircumference / (2 * Math.PI * h);
  const back: number = m.tailBase / h;
  const trunk: number = m.body / h + s.shoulderAhead + s.hipBehind;
  const limb = (side: "fore" | "hind"): QuadrupedProportionsLimbValues => {
    const { lengths } = DOG_LIMB_SEGMENTS[side];
    const scale: number = DOG_LIMB_SCALES[cohort][side];
    return [
      lengths[0] * scale,
      lengths[1] * scale,
      lengths[2] * scale,
      lengths[3] * scale,
    ];
  };
  return {
    lengths: { fore: limb("fore"), hind: limb("hind"), trunk },
    stance: {
      fore: DOG_LIMB_SEGMENTS.fore.angles,
      hind: DOG_LIMB_SEGMENTS.hind.angles,
    },
    back,
    buttock: trunk + s.buttockBehind,
    croup: {
      rise: (s.hipDrop - (DOG_SECTION.along * m.girth) / h) / 2,
      behind: s.buttockBehind / 2,
      depth: DOG_CROUP_DEPTHS[cohort],
    },
    withers: 1 - back,
    neck: { root: s.neckRoot, radius: m.neck / (2 * Math.PI * h) },
    head: {
      poll: { rise: s.pollRise, ahead: s.pollAhead },
      nose: { drop: s.noseDrop, ahead: s.stopAhead + m.snout / h },
      radius: s.headRadius,
      mouth: 0,
    },
    tail: {
      radius,
      length: m.tail / h,
      pitch: -180,
      dock: { rise: s.hipDrop, behind: DOG_TAIL_DOCKS[cohort] },
    },
    bones: {
      upperLimb: radius,
      lowerLimb: radius,
      cannon: radius,
      pastern: radius,
    },
    section: DOG_SECTION,
    track: { shoulders: m.chestWidth / 2 / h },
    colors: { coat: "#8a8c90", tail: "#d5d6d8" },
  };
}

/**
 * The dm_control dog's `collision_torso` ellipsoid has lateral and vertical
 * semi-axes of 0.09 and 0.11 m. These are its semi-axes over its perimeter, by
 * Ramanujan's second formula, `pi * (a + b) * (1 + 3h / (10 + sqrt(4 - 3h)))`
 * with `h = ((a - b) / (a + b)) ** 2`.
 */
const DOG_SECTION: Readonly<IQuadrupedProportionsSection> = {
  across: 0.1428820199194276,
  along: 0.17463357990152262,
};
