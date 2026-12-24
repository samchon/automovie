import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { humanBodyPlacesCervicale } from "../../body-anatomy/body-places/humanBodyPlacesCervicale";
import { humanHeadArcsTragionDrop } from "../head-arcs/humanHeadArcsTragionDrop";
import { humanHeadMidlineOf } from "../head-landmarks/humanHeadMidlineOf";
import { humanHeadNasionDepth } from "../head-landmarks/humanHeadNasionDepth";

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
 * mm (Beyron 1942).
 */
const JAW_FORWARD: number = 13;

/**
 * The globe's radius, mm (Bekerman, Gottlieb and Vaiman 2014, J. Ophthalmol.
 * 503645: 24 mm across in adults of either sex).
 */
const GLOBE_RADIUS: number = 12;

/**
 * Face landmarks ahead of tragion per head length and the outer corner of the
 * eye under the nasion per head height, women's and men's means of ANSUR 1988's
 * headboard (NATICK/TR-89/044), and the globe's front ahead of the outer orbital
 * rim, mm (Migliori and Gladstone 1984, Ophthalmology 91:1-5). ESTIMATE: the
 * outer corner of the eye stands for that bony rim, since no relation between
 * the two is published. A corner that lies ahead of the rim places the globe too
 * far forward by that distance.
 */
const FACE = {
  infraorbitaleForward: [78.7 / 187.22, 81.9 / 197.11],
  mentonForward: [75.9 / 187.22, 83.5 / 197.11],
  canthusForward: [56.1 / 187.22, 61.2 / 197.11],
  canthusBelowNasion: [6.2 / 217.6, 6.2 / 232],
  globeProtrusion: [15.4, 16.5],
} as const satisfies Record<string, readonly [number, number]>;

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
): IAutoMovieHumanSkeletonLaw.IHead {
  const own: 0 | 1 = measures.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const cervicale: number = humanBodyPlacesCervicale(measures);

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
  const reach: number = SKULL_SHARE * FACE.infraorbitaleForward[own] * head.length;
  const skull: AutoMovieVector3Tuple = [
    tragion[0] + reach * Math.cos(SKULL_DROP),
    tragion[1] - reach * Math.sin(SKULL_DROP),
    0,
  ];

  const nasion: number = humanHeadMidlineOf(measures, head).n - ear;
  const canthus: AutoMovieVector3Tuple = [
    FACE.canthusForward[own] * head.length,
    nasion - (head.exocanthionBelowNasion ?? FACE.canthusBelowNasion[own] * head.height),
    0,
  ];
  const hinge: number = JAW_FORWARD / Math.hypot(canthus[0], canthus[1]);
  const front: number = tragion[0] + (head.corneaBehindNasion === undefined ? canthus[0] + FACE.globeProtrusion[own]
    : humanHeadNasionDepth(measures.sex, head, nasion) - head.corneaBehindNasion);

  function eye(side: "left" | "right"): IAutoMovieHumanSkeletonLaw.IEye {
    const height: number = tragion[1] + canthus[1];
    const lateral: number = (side === "left" ? 1 : -1) * (head.interpupillaryDistance ??
      head.face.intercanthalWidth + head.face.eyePair[side].palpebralFissureLength) / 2;
    return {
      centre: [front - GLOBE_RADIUS, height, lateral],
      front: [front, height, lateral],
    };
  }

  return {
    neck,
    atlas: AutoMovieGeometryCurveMath64.mix(neck, skull, ATLAS_SHARE),
    skull,
    crown: [skull[0], measures.stature, 0],
    jaw: [tragion[0] + hinge * canthus[0], tragion[1] + hinge * canthus[1], 0],
    chin: [
      tragion[0] + FACE.mentonForward[own] * head.length,
      measures.stature - head.height,
      0,
    ],
    tragion,
    eyes: { left: eye("left"), right: eye("right") },
  };
}
