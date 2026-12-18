import {
  AutoMovieCoreGeometry,
  AutoMovieCoreModelCompiler,
} from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import { DOG_TAIL_DOCKS } from "./DOG_TAIL_DOCKS";
import type { DogCohort } from "./DogCohort";
import type { IDogBodyMeasures } from "./IDogBodyMeasures";
import type { IDogSkeletonSites } from "./IDogSkeletonSites";
import { ratioQuadrupedMeasure } from "./ratioQuadrupedMeasure";
import { scaleQuadrupedMeasure } from "./scaleQuadrupedMeasure";
import { sumQuadrupedMeasures } from "./sumQuadrupedMeasures";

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
  const over = (value: number): number => ratioQuadrupedMeasure(value, h);
  const radius: number = ratioQuadrupedMeasure(
    m.foreCircumference,
    h,
    1 / (2 * Math.PI),
  );
  const back: number = over(m.tailBase);
  const trunk: number = sumQuadrupedMeasures(
    [1, over(m.body)],
    [1, s.shoulderAhead],
    [1, s.hipBehind],
  );

  // The torso's section has the dm_control dog's semi-axes in proportion and
  // the cohort's girth for its perimeter.
  const perimeter: number = AutoMovieCoreGeometry.ellipsePerimeterRamanujan1(
    DOG_TORSO.across,
    DOG_TORSO.along,
  );
  const section = {
    across: ratioQuadrupedMeasure(DOG_TORSO.across, perimeter),
    along: ratioQuadrupedMeasure(DOG_TORSO.along, perimeter),
  };

  // The hindquarters' rounded end reaches the point of buttock from the loin:
  // its centre midway, and its depth half the distance.
  const loinDrop: number = sumQuadrupedMeasures(
    [1, s.hipDrop],
    [-1, over(scaleQuadrupedMeasure(section.along, m.girth))],
  );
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
        joint: sumQuadrupedMeasures([1, 1], [-1, s.shoulderDrop]),
      },
      hind: {
        offsets: DOG_LIMB_SEGMENTS.hind.offsets,
        joint: sumQuadrupedMeasures([1, back], [-1, s.hipDrop]),
      },
    },
    back,
    buttock: sumQuadrupedMeasures([1, trunk], [1, s.buttockBehind]),
    croup: {
      rise: ratioQuadrupedMeasure(loinDrop, 2),
      behind: ratioQuadrupedMeasure(s.buttockBehind, 2),
      depth: AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 0.5, powers: { square: 0.5 } }] },
        { square },
      ),
    },
    withers: sumQuadrupedMeasures([1, 1], [-1, back]),
    neck: {
      root: s.neckRoot,
      radius: ratioQuadrupedMeasure(m.neck, h, 1 / (2 * Math.PI)),
    },
    head: {
      poll: { rise: s.pollRise, ahead: s.pollAhead },
      nose: {
        drop: s.noseDrop,
        ahead: sumQuadrupedMeasures([1, s.stopAhead], [1, over(m.snout)]),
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
    track: { shoulders: ratioQuadrupedMeasure(m.chestWidth, h, 0.5) },
    colors: { coat: "#8a8c90", tail: "#d5d6d8" },
  };
}

/**
 * The dm_control dog's `collision_torso` ellipsoid: its lateral and vertical
 * semi-axes, metres (`dm_control/suite/dog.xml`, Apache-2.0).
 */
const DOG_TORSO = { across: 0.09, along: 0.11 } as const;
