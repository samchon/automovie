import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanDentition,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import type { IHumanFaceStations } from "../face-motion/IHumanFaceStations";
import { humanMouthCreate } from "../head/mouth/humanMouthCreate";
import type { HumanFaceLandmark } from "../profile-loft/face/HumanFaceLandmark";
import type { IHumanFace } from "../profile-loft/face/IHumanFace";
import type { prepareHumanFeatures } from "../profile-loft/face/prepareHumanFeatures";

/**
 * Place a person's face landmarks and the oral anatomy behind the closed lips, in
 * the skin's space: millimetres, +X forward, +Y up, +Z right.
 *
 * @param face Landmarks and borders of the lips on the person: millimetres left, up and forward.
 * @param joints Joints of the person with the jaw, in the same space.
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 * @param dentition Teeth of the person. Without them the means of adults hold.
 * @param notes Takes an entry for each piece of the mouth that does not fit.
 */
export function registerHumanSkinFace(
  { landmarks, right, vermilion, mouth: lips }: Pick<IHumanFace, "landmarks" | "right" | "vermilion"> & {
    readonly mouth: Pick<IHumanFace["mouth"], "middle">;
  },
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  sex: "female" | "male",
  accuracy: number,
  dentition?: IAutoMovieHumanDentition,
  notes: IAutoMovieConstructionDiagnostic[] = [],
  features?: ReturnType<typeof prepareHumanFeatures>,
): { faceLandmarks: IHumanFaceStations; mouth: IAutoMovieHumanOralAnatomy } {
  if (!joints.jaw) throw new RangeError("Missing joint: jaw");
  const turn = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    z,
    y,
    0 - x,
  ];
  const place = (name: HumanFaceLandmark): AutoMovieVector3Tuple => turn(
    landmarks[name],
  );
  const jaw: AutoMovieVector3Tuple = turn(joints.jaw);
  const left: NonNullable<IHumanFaceStations["leftEye"]> = {
    globe: turn(joints.leftEye!),
    endocanthion: place("endocanthion"),
    exocanthion: place("exocanthion"),
  };
  const reflect = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    x,
    y,
    -z,
  ];
  /** A border from the left corner to the right one. */
  const line = (
    points: readonly AutoMovieVector3Tuple[],
  ): AutoMovieVector3Tuple[] => points.map(turn).sort((a, b) => a[2] - b[2]);
  const [stomion, upper, lower, menton, cervical, cheilion] = [
    place("stomion"),
    place("labraleSuperius"),
    place("labraleInferius"),
    place("menton"),
    place("cervical"),
    place("cheilion"),
  ];

  const { mouth } = humanMouthCreate({
    stomion: stomion[1],
    width: Math.abs(cheilion[2]),
    upper: upper[1] - stomion[1],
    lower: stomion[1] - lower[1],
    subnasale: place("subnasale")[1],
    menton: [menton[0], menton[1]],
    cervical: [cervical[0], cervical[1]],
    sex: sex === "female" ? 1 : -1,
    accuracy,
    ...(dentition && { dentition }),
    gonion: place("gonion")[0],
    jaw: [jaw[0], jaw[1]],
    contact: (share) => lips.middle(share),
    // The mouth reads the lips' front at their contact and at the labrale only.
    front: (y) => (y === stomion[1] ? stomion[0] : upper[0]),
  }, notes, features?.reportTo(notes));
  return {
    mouth: {
      ...mouth,
      vermilion: { upper: line(vermilion.upper), lower: line(vermilion.lower) },
    },
    faceLandmarks: {
      globe: turn(joints.rightEye!),
      endocanthion: turn(right.endocanthion),
      exocanthion: turn(right.exocanthion),
      leftEye: left,
      nasion: place("nasion"),
      pronasale: place("pronasale"),
      subnasale: place("subnasale"),
      stomion,
      labraleInferius: lower,
      sublabiale: place("sublabiale"),
      pogonion: place("pogonion"),
      menton,
      cheilion: reflect(cheilion),
      tragion: reflect(place("tragion")),
    },
  };
}
