import {
  AutoMovieCoreGeometry,
  AutoMovieCoreModelCompiler,
} from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import { DOG_TAIL_DOCKS } from "./DOG_TAIL_DOCKS";
import type { DogCohort } from "./DogCohort";
import type { IDogBodyMeasures } from "./IDogBodyMeasures";
import type { IDogSkeletonSites } from "./IDogSkeletonSites";

/**
 * A coarse Husky from one whole cohort's mean measures.
 *
 * Huson, Srikanth and Ellis 2025, Genes 16:1355, Table 1 provides the separate
 * pet, show and sled cohorts' external measures, not skeletal lengths. The
 * dm_control dog supplies the joint sites and the limbs' segments, each limb
 * scaled by the compiler so that it reaches its cohort's shoulder or hip
 * height.
 * @param cohort The complete measured cohort, never a blend of its traits.
 */
export function buildDogBody(
  cohort: DogCohort,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const m: Readonly<IDogBodyMeasures> = DOG_BODY_MEASURES[cohort];
  const s: Readonly<IDogSkeletonSites> = DOG_SKELETON_SITES;
  const h: number = m.withers;
  const over = (value: number): number => value / h;
  const radius: number = m.foreCircumference / (2 * Math.PI * h);
  const back: number = over(m.tailBase);
  const trunk: number = over(m.body) + s.shoulderAhead + s.hipBehind;

  // The torso's section has the dm_control dog's semi-axes in proportion and
  // the cohort's girth for its perimeter.
  const perimeter: number = AutoMovieCoreGeometry.ellipsePerimeterRamanujan1(
    DOG_TORSO.across,
    DOG_TORSO.along,
  );
  const section = {
    across: DOG_TORSO.across / perimeter,
    along: DOG_TORSO.along / perimeter,
  };

  // The hindquarters' rounded end reaches the point of buttock from the loin:
  // its centre midway, and its depth half the distance.
  const loinDrop: number = s.hipDrop - over(section.along * m.girth);
  const square: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { drop: 2 } },
        { factor: 1, powers: { behind: 2 } },
      ],
    },
    { drop: loinDrop, behind: s.buttockBehind },
  );
  return {
    lengths: { trunk },
    stance: {},
    chains: {
      fore: {
        offsets: DOG_LIMB_SEGMENTS.fore.offsets,
        joint: 1 - s.shoulderDrop,
      },
      hind: {
        offsets: DOG_LIMB_SEGMENTS.hind.offsets,
        joint: back - s.hipDrop,
      },
    },
    back,
    buttock: trunk + s.buttockBehind,
    croup: {
      rise: loinDrop / 2,
      behind: s.buttockBehind / 2,
      depth: AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 0.5, powers: { square: 0.5 } }] },
        { square },
      ),
    },
    withers: 1 - back,
    neck: {
      root: s.neckRoot,
      radius: m.neck / (2 * Math.PI * h),
    },
    head: {
      poll: { rise: s.pollRise, ahead: s.pollAhead },
      nose: {
        drop: s.noseDrop,
        ahead: s.stopAhead + over(m.snout),
      },
      radius: s.headRadius,
      mouth: 0,
    },
    tail: {
      radius,
      length: over(m.tail),
      pitch: -180,
      dock: { rise: s.hipDrop, behind: DOG_TAIL_DOCKS[cohort] },
    },
    bones: {
      upperLimb: radius,
      lowerLimb: radius,
      cannon: radius,
      pastern: radius,
    },
    section,
    track: { shoulders: (0.5 * m.chestWidth) / h },
    colors: { coat: "#8a8c90", tail: "#d5d6d8" },
  };
}

/**
 * The dm_control dog's `collision_torso` ellipsoid: its lateral and vertical
 * semi-axes, metres (`dm_control/suite/dog.xml`, Apache-2.0).
 */
const DOG_TORSO = { across: 0.09, along: 0.11 } as const;
