import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieLandmarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { FIGURE_DIGITS } from "./FIGURE_DIGITS";
import { FIGURE_SIDES } from "./FIGURE_SIDES";
import type { IHumanFigure } from "./IHumanFigure";
import { KEYPOINT_TOES } from "./KEYPOINT_TOES";
import { faceKeypoints } from "./faceKeypoints";
import { figurePart } from "./figurePart";
import { jointTip } from "./jointTip";
import { prepareFigureLookup } from "./prepareFigureLookup";

/**
 * Where the keypoints of a figure lie on its links and sites: `body.<number>`,
 * `<side>Hand.<number>` and `toe.<number>`.
 *
 * The neck is the middle between both shoulders, as the detector takes it, and not a joint
 * of the neck. A toe point is the middle between the tips of the big and the small toe.
 */
export function keypointPlaces(figure: Pick<IHumanFigure, "solids" | "joints" | "face">): {
  readonly body: readonly IAutoMovieLandmarkSet.IPoint[];
  readonly toes: readonly IAutoMovieLandmarkSet.IPoint[];
} {
  const solids = prepareFigureLookup(figure.solids, ({ carrier }) => carrier.bone);
  const joints = prepareFigureLookup(figure.joints, ({ bone }) => bone);
  const face: ReadonlyMap<number, IAutoMovieVector3> = faceKeypoints({ solids, joints, face: figure.face });
  const toes: readonly IAutoMovieLandmarkSet.IPoint[] = KEYPOINT_TOES.map(
    ({ side }, index): IAutoMovieLandmarkSet.IPoint => {
      const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.add(
          jointTip(joints, `${side}HalluxDistal`),
          jointTip(joints, `${side}Toe5Distal`),
        ),
        0.5,
      );
      return at(
        `toe.${index}`,
        `${side}Toes`,
        AutoMovieGeometryVector3.subtract(middle, figurePart(solids, `${side}Toes`).carrier.origin),
      );
    },
  );
  return {
    body: [
      { id: "body.1", source: FIGURE_SIDES.map((side) => ({ type: "joint", joint: `${side}UpperArm`, weight: 0.5 })) },
      ...LIMB_LINKS.flatMap(([right, left, link]) => [
        at(`body.${right}`, `right${link}`),
        at(`body.${left}`, `left${link}`),
      ]),
      ...[...face].map(([number, offset]) => at(`body.${number}`, "head", offset)),
      ...FIGURE_SIDES.flatMap((side) => [
        at(`${side}Hand.0`, `${side}Hand`),
        ...FIGURE_DIGITS.flatMap((digit, finger) => [
          ...PHALANGES[digit === "Thumb" ? "thumb" : "finger"].map((
            phalanx,
            index,
          ) =>
            at(`${side}Hand.${4 * finger + index + 1}`, `${side}${digit}${phalanx}`)),
          at(`${side}Hand.${4 * finger + 4}`, AutoMovieHumanRigIds.SITES[`${side}${digit}Tip`]),
        ]),
      ]),
    ],
    toes,
  };
}

/** Numbers of the right and the left keypoint at the origin of a link. */
const LIMB_LINKS: readonly (readonly [right: number, left: number, link: string])[] = [
  [2, 5, "UpperArm"],
  [3, 6, "LowerArm"],
  [4, 7, "Hand"],
  [8, 11, "UpperLeg"],
  [9, 12, "LowerLeg"],
  [10, 13, "Foot"],
];

/** The three joints of a digit from the hand to its tip. */
const PHALANGES = {
  thumb: ["Metacarpal", "Proximal", "Distal"],
  finger: ["Proximal", "Intermediate", "Distal"],
} as const;

function at(
  id: string,
  joint: string,
  offset?: IAutoMovieVector3,
): IAutoMovieLandmarkSet.IPoint {
  return {
    id,
    source: [{ type: "joint", joint, weight: 1, ...(offset && { offset }) }],
  };
}
