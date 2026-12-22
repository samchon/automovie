import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { humanMouthCreate } from "../head/mouth/humanMouthCreate";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import { placeHumanLipBorder } from "./placeHumanLipBorder";

/**
 * Place a person's face landmarks and the oral anatomy behind the closed lips, in
 * the skin's space: millimetres, +X forward, +Y up, +Z right.
 *
 * @param joints Joints of the person with the jaw, in the preset's frame.
 * @param carry New place of each drawn point on the person.
 */
export function registerHumanSkinFace(
  { joints: drawn, landmarks, parts }: Pick<IHumanLoftPreset, "joints" | "landmarks" | "parts">,
  joints: IHumanLoftPreset["joints"],
  sex: "female" | "male",
  carry: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (point) => point,
): { faceLandmarks: IAutoMovieHumanFaceLandmarks; mouth: IAutoMovieHumanOralAnatomy } {
  if (!joints.jaw) throw new RangeError("Missing joint: jaw");
  const turn = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [z, y, -x];
  const place = (name: IHumanLoftPreset.Landmark): AutoMovieVector3Tuple => turn(carry(landmarks[name]));
  const [jaw, eye] = [turn(joints.jaw), joints.leftEye!];
  const left: NonNullable<IAutoMovieHumanFaceLandmarks["leftEye"]> = {
    globe: turn(eye), endocanthion: place("endocanthion"), exocanthion: place("exocanthion"),
  };
  const reflect = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x, y, -z];
  const [stomion, upper, lower, menton, cervical, cheilion] = [
    place("stomion"), place("labraleSuperius"), place("labraleInferius"), place("menton"), place("cervical"), place("cheilion"),
  ];

  const { mouth } = humanMouthCreate({
    stomion: stomion[1],
    width: Math.abs(cheilion[2]),
    upper: upper[1] - stomion[1],
    lower: stomion[1] - lower[1],
    gap: 0,
    subnasale: place("subnasale")[1],
    menton: [menton[0], menton[1]],
    cervical: [cervical[0], cervical[1]],
    sex: sex === "female" ? 1 : -1,
    gonion: place("gonion")[0],
    jaw: [jaw[0], jaw[1]],
    contact: () => stomion[1],
    // The mouth reads the lips' front at their contact and at the labrale only.
    front: (y) => (y === stomion[1] ? stomion[0] : upper[0]),
  });
  const vermilion: IAutoMovieHumanOralAnatomy["vermilion"] =
    parts.lips && placeHumanLipBorder(parts.lips, drawn, carry);
  return {
    mouth: { ...mouth, ...(vermilion && { vermilion }) },
    faceLandmarks: {
      globe: reflect(left.globe), endocanthion: reflect(left.endocanthion), exocanthion: reflect(left.exocanthion),
      leftEye: left,
      nasion: place("nasion"), pronasale: place("pronasale"), subnasale: place("subnasale"),
      stomion, labraleInferius: lower, sublabiale: place("sublabiale"), pogonion: place("pogonion"), menton,
      cheilion: reflect(cheilion), tragion: reflect(place("tragion")),
    },
  };
}
