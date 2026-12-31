import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { quantity } from "../authored-measures/quantity";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_COLORS } from "./DOG_COLORS";
import { DOG_JOINTS } from "./DOG_JOINTS";
import { DOG_LIMB_SEGMENTS } from "./DOG_LIMB_SEGMENTS";
import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import { DOG_TORSO } from "./DOG_TORSO";
import type { DogCohort } from "./DogCohort";
import type { IQuadrupedSpecies } from "./IQuadrupedSpecies";
import { tableQuadrupedCohorts } from "./tableQuadrupedCohorts";

/**
 * In dm_control's dog both the hip and the first caudal vertebra use the pelvis frame. The
 * first caudal joint is forward of the hip, so the backwards displacement is negative.
 * Scale by rig withers.
 */
const TAIL_DOCK = {
  operator: "/", left: difference<never>(-0.018108, sum(0.0082462, 0.011214)), right: 0.5726,
} as const;

/**
 * A coarse Husky, each cohort's body from its own mean measures.
 *
 * The table holds external measures of pet, show and sled dogs, not skeletal
 * lengths. The dm_control dog supplies the joint sites and the limbs' segments,
 * each limb scaled by the compiler so that it reaches its cohort's shoulder or
 * hip height. The colours are authored.
 *
 * @reference [Huson, Srikanth and Ellis 2025, Genes 16:1355](https://doi.org/10.3390/genes16111355):
 *   Table 1 mean body measures of pet, show and sled Siberian Huskies.
 */
export const DOG_SPECIES: IQuadrupedSpecies<DogCohort> = {
  family: "dog",
  name: "Siberian Husky",
  joints: DOG_JOINTS,
  units: { loinDrop: "m", buttockRun: "m", rumpSpan: "m" },
  cohorts: tableQuadrupedCohorts(DOG_BODY_MEASURES, (m, cohort) => {
    type Ratio = IAutoMovieModelDeclaration.IExpression<never>;
    const over = (value: Ratio): Ratio => ({ operator: "/", left: value, right: m.withers });
    // One radius, of the forefoot's circumference, for every bar of a limb.
    const radius = quantity("foreRadius");
    const back = over(m.tailBase);
    const trunk = sum<never>(over(m.body), sum(DOG_SKELETON_SITES.shoulderAhead, DOG_SKELETON_SITES.hipBehind));
    const { withersHeight, girth } = DOG_RECIPE_MODELS[cohort];
    return {
      withers: withersHeight,
      girth,
      girths: {
        neck: m.neck,
        fore: m.foreCircumference,
      },
      // The rounded rump runs from the loin to the point of buttock.
      laws: {
        loinDrop: {
          operator: "-",
          left: { operator: "*", left: DOG_SKELETON_SITES.hipDrop, right: { dimension: "withersHeight" } },
          right: { dimension: "barrelDepthRadius" },
        },
        buttockRun: { operator: "*", left: DOG_SKELETON_SITES.buttockBehind, right: { dimension: "withersHeight" } },
        rumpSpan: { type: "distance", offsets: ["loinDrop", "buttockRun"] },
      },
      body: {
        lengths: { trunk },
        stance: {},
        chains: {
          fore: { offsets: DOG_LIMB_SEGMENTS.fore.offsets, joint: difference<never>(1, DOG_SKELETON_SITES.shoulderDrop) },
          hind: { offsets: DOG_LIMB_SEGMENTS.hind.offsets, joint: difference<never>(back, DOG_SKELETON_SITES.hipDrop) },
        },
        back,
        buttock: sum<never>(trunk, DOG_SKELETON_SITES.buttockBehind),
        croup: {
          rise: { operator: "/", left: { dimension: "loinDrop" }, right: 2 },
          behind: scaled<never>(0.5, DOG_SKELETON_SITES.buttockBehind),
          depth: { operator: "/", left: { dimension: "rumpSpan" }, right: 2 },
        },
        withers: difference<never>(1, back),
        neck: { root: DOG_SKELETON_SITES.neckRoot, radius: quantity("neckRadius") },
        head: {
          poll: { rise: DOG_SKELETON_SITES.pollRise, ahead: DOG_SKELETON_SITES.pollAhead },
          nose: { drop: DOG_SKELETON_SITES.noseDrop, ahead: sum<never>(DOG_SKELETON_SITES.stopAhead, over(m.snout)) },
          radius: DOG_SKELETON_SITES.headRadius,
          mouth: 0,
        },
        tail: {
          radius,
          length: scaled(over(m.tail), { dimension: "withersHeight" }),
          pitch: -180,
          dock: { rise: DOG_SKELETON_SITES.hipDrop, behind: TAIL_DOCK },
        },
        bones: { upperLimb: radius, lowerLimb: radius, cannon: radius, pastern: radius },
        section: DOG_TORSO,
        track: { shoulders: over(scaled(0.5, m.chestWidth)) },
        colors: DOG_COLORS,
      },
    };
  }),
};
