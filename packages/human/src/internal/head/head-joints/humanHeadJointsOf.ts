import {
  AutoMovieGeometryCurveMath64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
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
import type { IHumanHeadMidline } from "../head-landmarks/IHumanHeadMidline";
import { humanHeadMidlineOf } from "../head-landmarks/humanHeadMidlineOf";
import { humanHeadNasionDepth } from "../head-landmarks/humanHeadNasionDepth";
import { humanNasalBridgeLength } from "../head-landmarks/humanNasalBridgeLength";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { humanSuprasternaleForward } from "./humanSuprasternaleForward";

const DEGREE: number = Math.PI / 180;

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
const NECK_DIRECTION = [
  AutoMovieGeometryMath.cos(NECK_RISE),
  AutoMovieGeometryMath.sin(NECK_RISE),
] as const;
const SKULL_DIRECTION = [
  AutoMovieGeometryMath.cos(SKULL_DROP),
  AutoMovieGeometryMath.sin(SKULL_DROP),
] as const;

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
  midline: IHumanHeadMidline = humanHeadMidlineOf(measures, head),
): IHumanSkeletonLaw.IHead {
  const own: 0 | 1 = measures.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const cervicale: number = measures.cervicaleForward;
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[own];
  const size: number = head.length /
    HUMAN_MEASURE_TABLE[measures.sex].headLength[0]!;

  const forward: number = humanSuprasternaleForward(measures);
  const down: number = measures.cervicaleHeight - measures.suprasternaleHeight;
  const [cos, sin] = NECK_DIRECTION;
  const neck: AutoMovieVector3Tuple = [
    cervicale + NECK_SHARE * (forward * cos + down * sin),
    measures.cervicaleHeight + NECK_SHARE * (forward * sin - down * cos),
    0,
  ];

  const ear: number = measures.stature -
    humanHeadArcsTragionDrop(head, measures.sex);
  const tragion: AutoMovieVector3Tuple = [
    cervicale + (ear - measures.cervicaleHeight) / AutoMovieGeometryMath.tan(measures.craniovertebralAngle * DEGREE),
    ear,
    0,
  ];
  const reach: number = SKULL_SHARE * mean.infraorbitaleAhead * size;
  const skull: AutoMovieVector3Tuple = [
    tragion[0] + reach * SKULL_DIRECTION[0],
    tragion[1] - reach * SKULL_DIRECTION[1],
    0,
  ];

  const { n, corner, pgx, turn, menton } = midline;
  const nasion: number = n - ear;
  const canthus: AutoMovieVector3Tuple = [
    (mean.ectocanthus[0] - mean.tragion[0]) * size,
    corner - ear,
    0,
  ];
  const hinge: number = JAW_FORWARD * size /
    AutoMovieGeometryMath.hypot(canthus[0], canthus[1]);
  const nose: number = tragion[0] + humanHeadNasionDepth(measures.sex, head, nasion);
  const front: number = nose - (head.corneaBehindNasion ??
      CORNEA_SHARE * humanNasalBridgeLength(measures.sex, head));

  function eye(side: "left" | "right"): IHumanSkeletonLaw.IEye {
    const height: number = tragion[1] + canthus[1];
    const lateral: number = (side === "left" ? 1 : -1) * (head.interpupillaryDistance ??
      head.face.intercanthalWidth + head.face.eyePair[side].palpebralFissureLength) / 2;
    // The front is the cornea's, which stands out of the globe.
    const { apex } = humanEyeGlobeDerive(
      resolveHumanEyeGlobe(head.face.eyeGlobe?.[side]),
    );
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
        ? tragion[0] + hinge * canthus[0] + JAW_CENTRE[0] * size
        : tragion[0] + head.jawAheadOfTragion,
      head.jawBelowTragion === undefined
        ? tragion[1] + hinge * canthus[1] + JAW_CENTRE[1] * size
        : tragion[1] - head.jawBelowTragion,
      0,
    ],
    // The jaw ends at the same menton as the skin. Its turn places it one
    // radius behind the pogonion, even when a depth was inferred.
    chin: [nose + (pgx - turn), menton, 0],
    tragion,
    eyes: { left: eye("left"), right: eye("right") },
  };
}

/**
 * The front of the cornea behind the root of the nose, as a share of the length of the
 * nose. The root stands 9 to 14 mm before it on adults.
 *
 * @reference Byrd and Hobar (1993), "Rhinoplasty: a practical guide for surgical planning",
 *   Plast Reconstr Surg 91(4):642-654: 0.28 of the length of the nose
 */
const CORNEA_SHARE: number = 0.28;
