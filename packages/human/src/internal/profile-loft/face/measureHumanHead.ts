import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { humanBitragionBreadth } from "../../head/head-landmarks/humanBitragionBreadth";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
import type { IHumanHead } from "./IHumanHead";

type ISites = IHumanHead["landmarks"];

/**
 * Places of the landmarks of one person's head by the person's own measures: the
 * midline by the law of the head's landmarks, the vault by its length and height,
 * and the widths by the measured breadths.
 *
 * All places count from the nasion, which stands as high over the eyes and as far
 * ahead of them as the person's own does. A place whose height or depth no
 * measure names keeps its share of the way between the ones beside it. So does the
 * wing of the nose, whose place counts by the height of the nose and by how far its
 * tip stands out.
 *
 * @param own Landmarks of the form in the person's girths.
 * @param eye Middle of the left eyeball, in millimetres: left, up and forward.
 * @returns The landmarks, the height of the line between the lips, and the notch over the tragus.
 */
export function measureHumanHead(
  own: ISites, eye: AutoMovieVector3Tuple, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
): { readonly goals: Partial<ISites>; readonly stomion: number; readonly tragion: AutoMovieVector3Tuple } {
  const joints: IHumanSkeletonLaw.IHead = humanHeadJointsOf(measures, head);
  const landmarks: IHumanHeadLandmarks = humanHeadLandmarksOf(measures, head, joints);
  const height: number = eye[1] + landmarks.nasion[1] - joints.eyes.left.centre[1];
  const ahead: number = eye[2] + landmarks.nasion[0] - joints.eyes.left.centre[0];
  const put = ([forward, up]: readonly [number, number]): AutoMovieVector3Tuple =>
    [0, height + up - landmarks.nasion[1], ahead + forward - landmarks.nasion[0]];
  const glabella: AutoMovieVector3Tuple = put(landmarks.glabella);
  const subnasale: AutoMovieVector3Tuple = put(landmarks.subnasale);
  const menton: AutoMovieVector3Tuple = put(landmarks.menton);
  const back: number = glabella[2] - head.length;
  /** The own heights and those of the person, from below. */
  const levels: (readonly [own: number, person: number])[] = [
    [own.menton[1], menton[1]], [own.subnasale[1], subnasale[1]], [own.nasion[1], height], [own.vertex[1], menton[1] + head.height],
  ];
  const level = (y: number): number => {
    let i: number = 1;
    while (i + 1 < levels.length && levels[i]![0] < y) ++i;
    const [[from, low], [to, high]] = [levels[i - 1]!, levels[i]!];
    return low + (high - low) * (y - from) / (to - from);
  };
  const beside = (half: number, [, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    [half, level(y), back + head.length * (z - own.opisthocranion[2]) / (own.glabella[2] - own.opisthocranion[2])];
  const pronasale: AutoMovieVector3Tuple = put(landmarks.pronasale);
  /** How far the nose of the person stands out against that of the form. */
  const out: number = (pronasale[2] - subnasale[2]) / (own.pronasale[2] - own.subnasale[2]);
  const stomionPoint: AutoMovieVector3Tuple = put(landmarks.stomion);
  const labraleSuperius: AutoMovieVector3Tuple = put(landmarks.labraleSuperius);
  const labraleInferius: AutoMovieVector3Tuple = put(landmarks.labraleInferius);
  const pogonion: AutoMovieVector3Tuple = put(landmarks.pogonion);
  // Mentolabial sulcus (sublabiale) lies ~48% down the labraleInferius–pogonion
  // chord, recessed ~4.0–5.0 mm (0.038 * faceHeight) posteriorly perpendicular to
  // the chord (Farkas 1994; Powell & Humphreys 1984).
  const slDz: number = pogonion[2] - labraleInferius[2];
  const slDy: number = pogonion[1] - labraleInferius[1];
  const slLen: number = AutoMovieGeometryMath.hypot(slDz, slDy) || 1;
  const slDepth: number = 0.038 * head.faceHeight;
  const sublabiale: AutoMovieVector3Tuple = [
    0,
    labraleInferius[1] + 0.48 * slDy - slDepth * (slDz / slLen),
    labraleInferius[2] + 0.48 * slDz + slDepth * (slDy / slLen),
  ];
  const [, up, forward] = put(landmarks.tragion);
  const lawGonion: AutoMovieVector3Tuple = put(landmarks.gonion);
  // The mandibular angle (gonion) lies anterior to the C1 atlas vertebra (Gray's Anatomy; Farkas 1994),
  // keeping the oropharyngeal posterior wall anterior to C1/skull even on large-vault pediatric or high-BMI builds.
  // Sexual dimorphism of the mandibular ramus and gonial angle follows published craniofacial norms
  // (Farkas 1994; Chole et al. 2013): women retain a softer, higher gonial angle (~125–128° from the
  // ANSUR headboard landmark), whereas men carry a longer vertical ramus and squarer posterior gonial
  // corner (~118–121°).
  const atlasAhead: number = ahead + Math.max(joints.atlas[0], joints.skull[0]) - landmarks.nasion[0];
  const isFemale: boolean = measures.sex === "female";
  const gonionY: number = isFemale ? lawGonion[1] : up - 0.75 * (up - menton[1]);
  const gonionAhead: number = isFemale ? lawGonion[2] : forward + 0.72 * (lawGonion[2] - forward);
  return { stomion: stomionPoint[1], tragion: [humanBitragionBreadth(measures.sex, head) / 2, up, forward], goals: {
    vertex: beside(0, own.vertex), opisthocranion: beside(0, own.opisthocranion),
    eurion: beside(head.length * head.cephalicIndex / 200, own.eurion),
    glabella, nasion: [0, height, ahead], pronasale, subnasale,
    alare: [head.face.nose.width / 2, level(own.alare[1]), subnasale[2] + out * (own.alare[2] - own.subnasale[2])],
    labraleSuperius, stomion: stomionPoint, labraleInferius, sublabiale,
    pogonion, menton,
    zygion: beside(head.faceWidth / 2, own.zygion),
    frontotemporale: beside(head.minimumFrontalWidth / 2, own.frontotemporale),
    gonion: [
      head.mandibularWidth / 2,
      // Mandibular angle lies above menton (>= 22% of lower facial height menton–subnasale; Farkas 1994).
      Math.max(menton[1] + 0.22 * (subnasale[1] - menton[1]), gonionY),
      Math.max(atlasAhead + 0.005 * head.length, gonionAhead),
    ],
  } };
}
