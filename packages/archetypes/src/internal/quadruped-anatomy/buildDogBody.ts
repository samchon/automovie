import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import type { DogCohort } from "./DogCohort";
import type { IDogBodyMeasures } from "./IDogBodyMeasures";
import type { IDogSkeletonSites } from "./IDogSkeletonSites";

/**
 * A coarse Husky control rig from one whole morphometric cohort mean.
 *
 * Huson, Srikanth and Ellis 2025, Genes 16:1355, Table 1 reports tape-measured
 * surface landmarks, not skeletal lengths
 * (https://doi.org/10.3390/genes16111355), by the protocol of Sutter et al.
 * 2008 (Mammalian Genome 19:713, Table 1): the upper hind leg runs from the
 * patella to the dorsal tail base, the lower from the hock to the patella. Pet,
 * show and sled means remain separate. The joints no tape reaches stand where
 * the dm_control dog's skeleton puts them from the same landmarks
 * (`DOG_SKELETON_SITES`): the hip joint below and behind the tail base, the
 * shoulder joint ahead of the withers, the neck's root, the poll, the stop and
 * the head's section. The tape triangle still places the patella: the tail
 * base stands over the hock, which tops a vertical foot, and the femur runs
 * from the hip to that patella. The foot measurement is divided equally into
 * two control bars; their historical Cannon/Pastern names do not turn that
 * discretization into measured canine metapodial or digit lengths. Initial
 * fore controls are vertical; the shared AutoMovieArchetypeQuadrupedBody
 * parent-solid construction connects an outside-body root by articulating its
 * two proximal controls with unchanged lengths and foot. That neutral
 * construction is authored geometry, not measured canine pose. Circular cross
 * sections and a straight tail are construction proxies; the round barrel's
 * girth is the chest's, so the rounded rump stands that half-depth over the
 * hip. No canine segment masses or paw material are known here.
 * @param cohort The complete measured cohort, never a blend of its traits.
 * @returns Its coarse control proportions; no anatomical or visual validation
 * is claimed.
 */
export function buildDogBody(
  cohort: DogCohort,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const m: Readonly<IDogBodyMeasures> = DOG_BODY_MEASURES[cohort];
  const s: Readonly<IDogSkeletonSites> = DOG_SKELETON_SITES;
  const h: number = m.withers;
  const foot: number = m.hindFoot;
  const reach: number = m.tailBase - foot;
  const a: number = m.upperHind;
  const b: number = m.lowerHind;

  // The tape triangle: the patella, from the tail base over the hock, by the law of cosines.
  const atBase: number = Math.acos(
    (reach * reach + a * a - b * b) / (2 * reach * a),
  );
  const atHock: number = Math.acos(
    (reach * reach + b * b - a * a) / (2 * reach * b),
  );

  // The femur from the hip joint to that patella, both from the tail base, ahead and down.
  const ahead: number = a * Math.sin(atBase) + s.hipBehind * h;
  const down: number = a * Math.cos(atBase) - s.hipDrop * h;
  const femur: number = Math.hypot(ahead, down);
  const barrel: number = m.girth / (2 * Math.PI);
  const neck: number = m.neck / (2 * Math.PI);
  const radius: number = m.foreCircumference / (2 * Math.PI * h);
  const withers: number = (h - m.upperFore - m.lowerFore - m.foreFoot) / h;
  const trunk: number = m.body / h + s.shoulderAhead + s.hipBehind;
  return {
    lengths: {
      fore: [
        m.upperFore / h,
        m.lowerFore / h,
        m.foreFoot / (2 * h),
        m.foreFoot / (2 * h),
      ],
      hind: [femur / h, b / h, foot / (2 * h), foot / (2 * h)],
      trunk,
    },
    stance: {
      fore: [0, 0, 0, 0],
      hind: [
        Math.atan2(ahead, down) / AutoMovieArchetypeUnits.DEGREE,
        -atHock / AutoMovieArchetypeUnits.DEGREE,
        0,
        0,
      ],
    },
    back: 1 - withers,
    buttock: trunk + s.buttockBehind,
    withers,
    neck: { root: s.neckRoot, radius: neck / h },
    head: {
      poll: { rise: s.pollRise, ahead: s.pollAhead },
      nose: { drop: s.noseDrop, ahead: s.stopAhead + m.snout / h },
      radius: s.headRadius,
      mouth: 0,
    },
    // The tail's root at the measured tail-base height over the hip, up and back from the rump's centre.
    tail: { radius, drop: 0, back: m.tail / h, dock: (s.hipDrop * h) / barrel },
    bones: {
      upperLimb: radius,
      lowerLimb: radius,
      cannon: radius,
      pastern: radius,
    },
    // No canine body width or depth at the girth is read, so the barrel's section stays round.
    section: 1,
    track: {
      inset: (barrel - m.chestWidth / 2) * AutoMovieArchetypeUnits.CENTIMETRE,
    },
    colors: { coat: "#8a8c90", tail: "#d5d6d8" },
  };
}
