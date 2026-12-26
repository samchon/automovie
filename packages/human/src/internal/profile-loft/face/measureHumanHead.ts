import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { humanBitragionBreadth } from "../../head/head-landmarks/humanBitragionBreadth";
import type { IHumanHead } from "./IHumanHead";

type ISites = IHumanHead["landmarks"];

/** Submental inclination in degrees where the person states none, as the contract declares it. */
const SUBMENTAL: number = 20;
/**
 * Shortest floor under the chin that is drawn, as a share of the depth of the jaw from the
 * menton back to the tragion.
 *
 * ESTIMATE: a third of the 0.59 of women and men alike, 44 and 50 mm (Arnett 1999, without the
 * part before the menton) over 75.9 and 83.5 mm (Gordon et al. 1989). A throat farther ahead
 * leaves no chin before it.
 */
const SHORTEST: number = 0.2;

/**
 * Places of the landmarks of one person's head by the person's own measures: the
 * midline by the law of the head's landmarks, the vault as the form has it, which is
 * laid by the head's length, breadth and height, and the widths by the measured breadths.
 *
 * All places count from the nasion, which stands as high over the eyes and as far
 * ahead of them as the person's own does. A place whose height no measure names keeps
 * its share of the way between the ones beside it, and one whose depth none names keeps
 * that of the form. The place of the wing of the nose counts by the height of the nose and
 * by how far its tip stands out.
 *
 * @param own Landmarks of the form in the person's girths.
 * @param eye Middle of the left eyeball, in millimetres: left, up and forward.
 * @param joints Joints of the person's head by the same measures.
 * @param landmarks Landmarks of the person's midline in the frame of those joints.
 * @param throat Two points of the straight front of the person's neck, from below, in the frame of the eye.
 * @param notes Takes what the head does not reach.
 * @returns The landmarks, the height of the line between the lips, and the notch over the tragus.
 */
export function measureHumanHead(
  own: ISites, eye: AutoMovieVector3Tuple, joints: IHumanSkeletonLaw.IHead, landmarks: IHumanHeadLandmarks,
  throat: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity, notes: IAutoMovieConstructionDiagnostic[],
): { readonly goals: Partial<ISites>; readonly stomion: number; readonly tragion: AutoMovieVector3Tuple } {
  const height: number = eye[1] + landmarks.nasion[1] - joints.eyes.left.centre[1];
  const ahead: number = eye[2] + landmarks.nasion[0] - joints.eyes.left.centre[0];
  const put = ([forward, up]: readonly [number, number]): AutoMovieVector3Tuple =>
    [0, height + up - landmarks.nasion[1], ahead + forward - landmarks.nasion[0]];
  const glabella: AutoMovieVector3Tuple = put(landmarks.glabella);
  const subnasale: AutoMovieVector3Tuple = put(landmarks.subnasale);
  const menton: AutoMovieVector3Tuple = put(landmarks.menton);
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
  const beside = (half: number, [, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [half, level(y), z];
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
  // The floor under the chin leaves the menton at the stated angle and ends where it meets the front of the neck.
  const fall: number = (head.submentalInclination ?? SUBMENTAL) * Math.PI / 180;
  const [sin, cos]: [number, number] = [AutoMovieGeometryMath.sin(fall), AutoMovieGeometryMath.cos(fall)];
  const [low, high]: typeof throat = throat;
  const [rise, lean]: [number, number] = [high[1] - low[1], high[2] - low[2]];
  const meet: number = ((low[1] - menton[1]) * lean - (low[2] - menton[2]) * rise) / (cos * rise - sin * lean);
  const shortest: number = SHORTEST * (menton[2] - forward);
  const floor: number = Math.max(meet, shortest);
  if (meet < shortest) notes.push({
    node: "head", contract: "a chin before the throat",
    detail: `The front of the neck meets the floor under the chin ${meet.toFixed(1)} mm behind the menton. The head is drawn with ${shortest.toFixed(1)} mm.`,
  });
  const cervical: AutoMovieVector3Tuple = [0, menton[1] - floor * sin, menton[2] - floor * cos];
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
    // The form's vault already has the length, the breadth and the height of the person's head.
    vertex: own.vertex, opisthocranion: own.opisthocranion, eurion: own.eurion,
    glabella, nasion: [0, height, ahead], pronasale, subnasale,
    alare: [head.face.nose.width / 2, level(own.alare[1]), subnasale[2] + out * (own.alare[2] - own.subnasale[2])],
    labraleSuperius, stomion: stomionPoint, labraleInferius, sublabiale,
    pogonion, menton, cervical,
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
