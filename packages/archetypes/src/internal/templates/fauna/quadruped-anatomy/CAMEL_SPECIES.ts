import { scaled } from "../authored-measures/scaled";
import { quantity } from "../authored-measures/quantity";
import { CAMELID_JOINT_ANGLES } from "./CAMELID_JOINT_ANGLES";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_COLORS } from "./CAMEL_COLORS";
import type { CamelCohortsName } from "./CamelCohortsName";
import { DOG_JOINTS } from "./DOG_JOINTS";
import type { IQuadrupedSpecies } from "./IQuadrupedSpecies";
import { bendQuadrupedJoints } from "./bendQuadrupedJoints";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";
import { tableQuadrupedCohorts } from "./tableQuadrupedCohorts";

/**
 * A coarse dromedary.
 *
 * Its shoulder and the joints below its trunk bend as `CAMELID_JOINT_ANGLES`
 * tells. Nobody measured the others on a camel, which borrow a dog's.
 *
 * Neck length is larynx to brisket attachment, head length is occipital crest to
 * nose, head breadth is a tape path between ears via the crest, and chest girth
 * excludes the hump. Taking those surface measures for round bars is a coarse
 * reading, not recovered camel anatomy.
 *
 * The limbs are the normal external conformation means of 208 other camels, 159
 * males and 49 females, in metres: shoulder to elbow, elbow to carpus, carpus to
 * fetlock and the reported fore digit, then hip to stifle, stifle to tarsus,
 * tarsus to fetlock and the reported hind digit. That study states neither the
 * size of its normal group nor a height, so the lengths stand as they are.
 *
 * The tail's length, the directions and the bars' radii are estimates, and so are
 * the colours. None of the directions is a measured joint angle.
 *
 * @reference [Diop et al. 2020, REMVT 73:247-254](https://doi.org/10.19182/remvt.31948):
 *   dromedary camel morphotype body measurements.
 * @reference [Mostafa and Khalil 2018](https://doi.org/10.5958/2277-8934.2018.00022.X):
 *   Tables 2-3 dromedary body measurements.
 */
export const CAMEL_SPECIES: IQuadrupedSpecies<CamelCohortsName> = {
  family: "camel",
  name: "Mauritanian dromedary",
  joints: bendQuadrupedJoints(DOG_JOINTS, CAMELID_JOINT_ANGLES),
  cohorts: tableQuadrupedCohorts(CAMEL_COHORTS_MEASURES, (m) => ({
    withers: m.withers,
    girth: m.girth,
    girths: { neck: m.neckGirth },
    body: buildQuadrupedBodyProfile({
      measures: {
        withers: m.withers,
        body: m.body,
        neck: m.neck,
        neckRadius: quantity("neckRadius"),
        head: m.head,
        headRadius: scaled(0.5, m.headBreadth),
        tail: scaled<never>(0.3, m.withers),
      },
      fore: [0.3863, 0.5229, 0.2779, 0.1523],
      hind: [0.4534, 0.4683, 0.4192, 0.1337],
      construction: {
        withersRadius: 0.055,
        pelvisRun: 0.15,
        neckRootDrop: 0.12,
        neckPitch: 55,
        headPitch: 20,
        tailPitch: 75,
        tailRadius: 0.009,
        tailDock: 0.5,
        inset: 0.2,
        forePitch: [-15, 10, 0, 0],
        hindPitch: [22, -20, 0, 0],
        barRadii: [0.045, 0.026, 0.018, 0.023],
      },
      colors: CAMEL_COLORS,
    }),
  })),
};
