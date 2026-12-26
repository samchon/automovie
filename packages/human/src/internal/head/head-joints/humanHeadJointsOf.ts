import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import type { IHumanSkeletonLaw } from "../IHumanSkeletonLaw";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../eye-globe/resolveHumanEyeGlobe";
import { humanHeadArcsTragionDrop } from "../head-arcs/humanHeadArcsTragionDrop";
import { humanHeadMidlineOf } from "../head-landmarks/humanHeadMidlineOf";
import { humanHeadNasionDepth } from "../head-landmarks/humanHeadNasionDepth";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";

const DEGREE: number = Math.PI / 180;

/**
 * Suprasternale ahead of cervicale, per neck base girth: 138 mm between the two
 * on the midsize man (Robbins 1983, UMTRI-83-53-2) over ANSUR 1988's men's mean
 * height difference, 81 mm, and neck base girth, 408.4 mm.
 */
const SUPRASTERNALE_FORWARD: number = 0.2736;

/**
 * The C7/T1 joint from cervicale: a share of the way to suprasternale, turned
 * up from it (Reed et al. 1999, SAE 1999-01-0959).
 */
const NECK_SHARE: number = 0.55;
const NECK_RISE: number = 8 * DEGREE;

/**
 * The skull's joint from tragion: a share of the distance to infraorbitale,
 * turned down from it (Reed et al. 1999).
 */
const SKULL_SHARE: number = 0.31;
const SKULL_DROP: number = 117 * DEGREE;

/**
 * The atlas joint on the line from the neck's joint to the skull's, one of the
 * seven levels from C7 to the skull below its end. ESTIMATE: the levels are
 * taken as equal and the neck as straight, though C2 is taller than the
 * levels under it.
 */
const ATLAS_SHARE: number = 6 / 7;

/**
 * The jaw's hinge axis from tragion on the line to the outer corner of the eye,
 * mm at the mean head length (Beyron 1942).
 */
const JAW_FORWARD: number = 13;

/**
 * The centre about which the jaw opens from that axis, forward and up, mm at the
 * mean head length: the condyles glide as the jaw opens, so its whole turn runs
 * about a lower point.
 *
 * ESTIMATE: the centre of a wide opening serves every opening. It lies nearer to
 * the axis in a small one.
 *
 * @reference [Mehl et al. 2025](https://doi.org/10.1007/s00784-025-06619-4): near
 *   a full opening the centre stands 32.4 mm below and 0.2 mm behind the condyle.
 */
const JAW_CENTRE: readonly [forward: number, up: number] = [-0.2, -32.4];

/**
 * The globe's front ahead of the outer orbital rim, women then men, mm at the mean
 * head length (Migliori and Gladstone 1984, Ophthalmology 91:1-5). ESTIMATE: the
 * outer corner of the eye stands for that bony rim, since no relation between
 * the two is published. A corner that lies ahead of the rim places the globe too
 * far forward by that distance.
 */
const GLOBE_PROTRUSION: readonly [number, number] = [15.4, 16.5];

/**
 * Place the neck's and head's joints from a person's body and head measures,
 * the head level in the Frankfort plane.
 *
 * @param measures Resolved body measures, mm.
 * @param head Resolved head measures, mm.
 * @returns Joint centres and ends in the calibration frame, mm.
 */
export function humanHeadJointsOf(
  measures: IAutoMovieHumanBodyMeasures,
  head: IAutoMovieHumanHeadIdentity,
): IHumanSkeletonLaw.IHead {
  const own: 0 | 1 = measures.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const cervicale: number = measures.cervicaleForward;
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[own];
  const size: number = head.length / HUMAN_MEASURE_TABLE[measures.sex].headLength[0]!;

  const forward: number = SUPRASTERNALE_FORWARD * measures.neckBaseCircumference;
  const down: number = measures.cervicaleHeight - measures.suprasternaleHeight;
  const cos: number = Math.cos(NECK_RISE);
  const sin: number = Math.sin(NECK_RISE);
  const neck: AutoMovieVector3Tuple = [
    cervicale + NECK_SHARE * (forward * cos + down * sin),
    measures.cervicaleHeight + NECK_SHARE * (forward * sin - down * cos),
    0,
  ];

  const ear: number = measures.stature - humanHeadArcsTragionDrop(head, measures.sex);
  const tragion: AutoMovieVector3Tuple = [
    cervicale + (ear - measures.cervicaleHeight) / Math.tan(measures.craniovertebralAngle * DEGREE),
    ear,
    0,
  ];
  const reach: number = SKULL_SHARE * mean.infraorbitaleAhead * size;
  const skull: AutoMovieVector3Tuple = [
    tragion[0] + reach * Math.cos(SKULL_DROP),
    tragion[1] - reach * Math.sin(SKULL_DROP),
    0,
  ];

  const nasion: number = humanHeadMidlineOf(measures, head).n - ear;
  const canthus: AutoMovieVector3Tuple = [
    (mean.ectocanthus[0] - mean.tragion[0]) * size,
    nasion - (head.exocanthionBelowNasion ??
      (mean.ectocanthus[1] - mean.sellion[1]) * head.height / mean.menton[1]),
    0,
  ];
  const hinge: number = JAW_FORWARD * size / Math.hypot(canthus[0], canthus[1]);
  const front: number = tragion[0] + (head.corneaBehindNasion === undefined ? canthus[0] + GLOBE_PROTRUSION[own] * size
    : humanHeadNasionDepth(measures.sex, head, nasion) - head.corneaBehindNasion);

  function eye(side: "left" | "right"): IHumanSkeletonLaw.IEye {
    const height: number = tragion[1] + canthus[1];
    const lateral: number = (side === "left" ? 1 : -1) * (head.interpupillaryDistance ??
      head.face.intercanthalWidth + head.face.eyePair[side].palpebralFissureLength) / 2;
    // The front is the cornea's, which stands out of the globe.
    const { apex } = humanEyeGlobeDerive(resolveHumanEyeGlobe(head.face.eyeGlobe?.[side]));
    return {
      centre: [front - apex, height, lateral],
      front: [front, height, lateral],
    };
  }

  return {
    neck,
    atlas: AutoMovieGeometryCurveMath64.mix(neck, skull, ATLAS_SHARE),
    skull,
    crown: [skull[0], measures.stature, 0],
    jaw: [
      head.jawAheadOfTragion === undefined
        ? tragion[0] + hinge * canthus[0] + JAW_CENTRE[0] * size : tragion[0] + head.jawAheadOfTragion,
      head.jawBelowTragion === undefined
        ? tragion[1] + hinge * canthus[1] + JAW_CENTRE[1] * size : tragion[1] - head.jawBelowTragion,
      0,
    ],
    chin: [
      tragion[0] + (mean.menton[0] - mean.tragion[0]) * size,
      measures.stature - head.height,
      0,
    ],
    tragion,
    eyes: { left: eye("left"), right: eye("right") },
  };
}
