import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { matchHumanSides } from "../matchHumanSides";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanFace } from "./IHumanFace";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { layHumanHead } from "./layHumanHead";
import { openHumanLids } from "./openHumanLids";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanHeadForm } from "./prepareHumanHeadForm";
import { prepareHumanLipProfile } from "./prepareHumanLipProfile";

/**
 * Lay the head of one person with the openings of its eyes and its mouth, and
 * read its landmarks. Nothing is drawn yet.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param neck The person's neck, on which the head stands.
 * @param notes Takes what the head does not reach.
 * @returns `lids` holds the opening of the left eye, and in the mirror that of the right one where it differs.
 */
export function layHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  neck: IHumanNeck, notes: IAutoMovieConstructionDiagnostic[], headForm?: IHumanLimbForm,
  features?: ReturnType<typeof prepareHumanFeatures>,
): Omit<IHumanFace, "sketches"> & { readonly head: IHumanHead; readonly lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening] } {
  const head: IHumanHead = layHumanHead(joints, measures, identity, neck, notes, prepareHumanHeadForm(features, headForm));
  const opening = (eye: AutoMovieVector3Tuple, side: "left" | "right"): IHumanLidOpening => {
    const anatomical = (): IHumanLidOpening => openHumanLids(eye, measures.sex, identity, side);
    return features?.draw("lids", side, eye, anatomical, (part: IHumanLidOpening): boolean =>
      part.eye.every((value: number, i: number): boolean => value === eye[i]) && part.radius > 0 && part.axial > 0 &&
      part.half[0] > 0 && part.half[1] > 0 && part.lap > 0 && part.lap < 1) ?? anatomical();
  };
  const left: IHumanLidOpening = opening(joints.leftEye!, "left");
  const { eyePair, eyeGlobe } = identity.face;
  const other: AutoMovieVector3Tuple = reflectHumanPoint(joints.rightEye!);
  const right: IHumanLidOpening | null = !features?.has("lids") &&
    matchHumanSides(joints.leftEye!, other, "joint") &&
    matchHumanSides([eyePair.left, eyeGlobe?.left], [eyePair.right, eyeGlobe?.right], "authored")
    ? null : opening(other, "right");
  const corner = ({ eye, margin }: IHumanLidOpening, share: 0 | 1): AutoMovieVector3Tuple => V.add(eye, margin(share, "upper"));
  const mouth: IHumanMouth = prepareHumanLipProfile(head, identity, features);
  const contact = (side: number): AutoMovieVector3Tuple => [
    side * mouth.half,
    ...mouth.contact(side),
  ];
  const border = (lip: "upper" | "lower"): AutoMovieVector3Tuple[] => {
    const points: AutoMovieVector3Tuple[] = new Array(2 * BORDER + 1);
    for (let i: number = 0; i <= BORDER; ++i) {
      const side: number = i / BORDER;
      const point: AutoMovieVector3Tuple = [side * mouth.half, ...mouth.border(side, lip)];
      points[BORDER + i] = point;
      if (i) points[BORDER - i] = reflectHumanPoint(point);
    }
    return points;
  };
  return {
    head,
    lids: right ? [left, right] : [left],
    mouth,
    right: { endocanthion: reflectHumanPoint(corner(right ?? left, 0)), exocanthion: reflectHumanPoint(corner(right ?? left, 1)) },
    landmarks: {
      ...head.landmarks,
      stomion: contact(0),
      cheilion: contact(1),
      tragion: head.tragion,
      endocanthion: corner(left, 0),
      exocanthion: corner(left, 1),
    },
    vermilion: { upper: border("upper"), lower: border("lower") },
  };
}

/** Points of a border of the lips on each side of the midline. */
const BORDER: number = 12;
