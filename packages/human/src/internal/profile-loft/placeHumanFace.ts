import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";

import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import { HUMAN_HEAD_PROPORTIONS } from "../head/head-prior/HUMAN_HEAD_PROPORTIONS";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";

/**
 * Place the landmarks of a head on one person: the midline and the heights by
 * the law of the head's landmarks, the widths by the measured breadths, the
 * lids round the eyeball and the ear round the tragion by their own sizes.
 *
 * The law stands on the skeleton that the same measures give. A bind may hold
 * the head elsewhere, so all places move with its left eye.
 *
 * @param preset Drawn head. A place keeps its drawn way to the next one that a
 *   measure names wherever no measure names its own.
 * @returns Places in millimetres: left, up and forward.
 */
export function placeHumanFace(
  { joints: drawn, landmarks: own, places = [] }: Pick<IHumanLoftPreset, "joints" | "landmarks" | "places">,
  joints: IHumanLoftPreset["joints"],
  parameters: IAutoMovieHumanParameters,
  measures: IAutoMovieHumanBodyMeasures,
): Partial<IHumanLoftPreset["landmarks"]> {
  if (!places.length) return {};
  const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(parameters, measures);
  const law: IAutoMovieHumanSkeletonLaw.IHead = humanHeadJointsOf(measures, head);
  const layout: IAutoMovieHumanHeadLayout = humanHeadLandmarksOf(measures, head, law);
  const { landmarks, vertex, centre } = layout;
  const eye: AutoMovieVector3Tuple = joints.leftEye!;
  const [forward, up]: readonly [number, number] = [eye[2] - law.eyes.left.centre[0], eye[1] - law.eyes.left.centre[1]];
  const put = (wide: number, [ahead, height]: readonly [number, number]): AutoMovieVector3Tuple =>
    [wide, height + up, ahead + forward];
  const breadth: number = head.length * head.cephalicIndex / 100;
  const bitragion: number = head.bitragionBreadth ??
    HUMAN_HEAD_PROPORTIONS.bitragion[measures.sex === "female" ? 0 : 1] * breadth;
  // The vault keeps the drawn height and depth of its widest and its hindmost place.
  const [front, back] = [own.glabella[2], own.opisthocranion[2]];
  const vault = (wide: number, at: AutoMovieVector3Tuple): AutoMovieVector3Tuple => put(wide, [
    centre + head.length * ((at[2] - back) / (front - back) - 0.5),
    vertex + head.height * (at[1] - own.vertex[1]) / (own.vertex[1] - own.menton[1]),
  ]);
  /** A place beside the eyeball keeps its drawn distance from the middle of it and turns to its own breadth or height. */
  const lid = (at: AutoMovieVector3Tuple, { wide, high }: { wide?: number; high?: number }): AutoMovieVector3Tuple => {
    const off: AutoMovieVector3Tuple = V.sub(at, drawn.leftEye!);
    const [x, y]: readonly [number, number] = [wide === undefined ? off[0] : wide - eye[0], high ?? off[1]];
    return V.add(eye, [x, y, Math.sqrt(Math.max(0, V.dot(off, off) - x * x - y * y))]);
  };
  const { inner, outer, upper, lower, pupilHeight } = layout.left;

  const stomion: AutoMovieVector3Tuple = put(0, landmarks.stomion);
  const subnasale: AutoMovieVector3Tuple = put(0, landmarks.subnasale);
  const tragion: AutoMovieVector3Tuple = put(bitragion / 2, landmarks.tragion);
  // The ear's long axis runs from its lowest to its highest place, its breadth square to that from the root of the helix backwards.
  const { length, breadth: wide, protrusion } = head.earPair.left;
  const axis = (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [0, to[1] - from[1], to[2] - from[2]];
  const long: AutoMovieVector3Tuple = axis(own.subaurale, own.superaurale);
  const along: AutoMovieVector3Tuple = V.scale(long, 1 / V.norm(long));
  const across: AutoMovieVector3Tuple = [0, -along[2], along[1]];
  const auricle = (at: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const off: AutoMovieVector3Tuple = V.sub(at, own.tragion);
    return V.combine([
      [1, tragion],
      [V.dot(off, along) * length / V.norm(long), along],
      [V.dot(off, across) * wide / V.dot(axis(own.postaurale, own.otobasionSuperius), across), across],
      [off[0] * protrusion / (own.helix[0] - own.mastoid[0]), [1, 0, 0]],
    ]);
  };

  const all: Partial<IHumanLoftPreset["landmarks"]> = {
    vertex: vault(0, own.vertex),
    opisthocranion: vault(0, own.opisthocranion),
    eurion: vault(breadth / 2, own.eurion),
    glabella: put(0, landmarks.glabella),
    nasion: put(0, landmarks.nasion),
    pronasale: put(0, landmarks.pronasale),
    subnasale,
    alare: V.add(subnasale, [head.face.nose.width / 2, own.alare[1] - own.subnasale[1], own.alare[2] - own.subnasale[2]]),
    labraleSuperius: put(0, landmarks.labraleSuperius),
    stomion,
    labraleInferius: put(0, landmarks.labraleInferius),
    pogonion: put(0, landmarks.pogonion),
    menton: put(0, landmarks.menton),
    tragion,
    zygion: put(head.faceWidth / 2, landmarks.zygion),
    frontotemporale: put(head.minimumFrontalWidth / 2, landmarks.frontal),
    gonion: put(head.mandibularWidth / 2, landmarks.gonion),
    endocanthion: lid(own.endocanthion, { wide: inner }),
    exocanthion: lid(own.exocanthion, { wide: outer }),
    palpebraleSuperius: lid(own.palpebraleSuperius, { high: upper - pupilHeight }),
    palpebraleInferius: lid(own.palpebraleInferius, { high: lower - pupilHeight }),
    cheilion: V.add(stomion, [
      head.face.mouth.width / 2, own.cheilion[1] - own.stomion[1], own.cheilion[2] - own.stomion[2],
    ]),
    superaurale: auricle(own.superaurale),
    subaurale: auricle(own.subaurale),
    postaurale: auricle(own.postaurale),
    otobasionSuperius: auricle(own.otobasionSuperius),
    helix: auricle(own.helix),
  };
  return Object.fromEntries(places.map((name) => {
    const place: AutoMovieVector3Tuple | undefined = all[name];
    if (!place) throw new RangeError(`No measure places the landmark ${name}.`);
    return [name, place];
  }));
}
