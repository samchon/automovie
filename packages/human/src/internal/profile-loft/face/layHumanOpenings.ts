import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { matchHumanSides } from "../matchHumanSides";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanFace } from "./IHumanFace";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { openHumanLids } from "./openHumanLids";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanLipProfile } from "./prepareHumanLipProfile";

/** Place the eyes and lips on an already fitted head. Only selections
 * that leave the relief of this head unchanged can share the fit. */
export function layHumanOpenings(
  head: IHumanHead,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  features?: ReturnType<typeof prepareHumanFeatures>,
  notes?: IAutoMovieConstructionDiagnostic[],
): Omit<IHumanFace, "sketches"> & { readonly head: IHumanHead; readonly lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening] } {
  const opening = (
    eye: AutoMovieVector3Tuple,
    side: "left" | "right",
  ): IHumanLidOpening => {
    let measured: IHumanLidOpening | undefined;
    const anatomical = (): IHumanLidOpening => {
      measured ??= openHumanLids(eye, measures.sex, identity, side, notes);
      return measured;
    };
    const drawn = features?.draw("lids", side, eye, anatomical, (
      part: IHumanLidOpening,
    ): boolean =>
      part.eye.every((value: number, i: number): boolean => value === eye[i]) && part.radius > 0 && part.axial > 0 &&
      part.half[0] > 0 && part.half[1] > 0 &&
      part.under > 0 && part.under < part.lap && part.lap < 1) ?? anatomical();
    // A builder can remove just the fold from a measured lid. Its inherited
    // brow support and the matching sink still close over the old height.
    if (!measured || drawn === measured || drawn.crease.depth !== 0 ||
        measured.crease.depth === 0 ||
        (drawn.breadth !== measured.breadth && drawn.beside !== measured.beside))
      return drawn;
    const { face } = identity;
    const plain = openHumanLids(eye, measures.sex, {
      face: {
        ...face,
        eyePair: { ...face.eyePair, [side]: { ...face.eyePair[side], creaseDepth: 0 } },
      },
    }, side);
    return {
      ...drawn,
      crease: plain.crease,
      breadth: drawn.breadth === measured.breadth ? plain.breadth : drawn.breadth,
      beside: drawn.beside === measured.beside ? plain.beside : drawn.beside,
    };
  };
  const left: IHumanLidOpening = opening(joints.leftEye!, "left");
  const { eyePair, eyeGlobe } = identity.face;
  const other: AutoMovieVector3Tuple = reflectHumanPoint(joints.rightEye!);
  const right: IHumanLidOpening | null = !features?.has("lids") &&
    matchHumanSides(joints.leftEye!, other, "joint") &&
    matchHumanSides([eyePair.left, eyeGlobe?.left], [eyePair.right, eyeGlobe?.right], "authored")
    ? null : opening(other, "right");
  const corner = (
    { eye, margin }: IHumanLidOpening,
    share: 0 | 1,
  ): AutoMovieVector3Tuple => V.add(eye, margin(share, "upper"));
  const mouth: IHumanMouth = prepareHumanLipProfile(head, identity, features);
  const contact = (side: number): AutoMovieVector3Tuple => [
    side * mouth.half,
    ...mouth.contact(side),
  ];
  const border = (lip: "upper" | "lower"): AutoMovieVector3Tuple[] => {
    const points: AutoMovieVector3Tuple[] = new Array(2 * BORDER + 1);
    for (let i: number = 0; i <= BORDER; ++i) {
      const side: number = i / BORDER;
      const point: AutoMovieVector3Tuple = [
        side * mouth.half,
        ...mouth.border(side, lip),
      ];
      points[BORDER + i] = point;
      if (i) points[BORDER - i] = reflectHumanPoint(point);
    }
    return points;
  };
  // Reading a lid or a head measure alone needs no depth net. Keep
  // authored callbacks in their original order during preparation.
  const opposite = {
    endocanthion: reflectHumanPoint(corner(right ?? left, 0)),
    exocanthion: reflectHumanPoint(corner(right ?? left, 1)),
  };
  let centre = features ? contact(0) : undefined;
  let cornerOfMouth = features ? contact(1) : undefined;
  const endocanthion = corner(left, 0);
  const exocanthion = corner(left, 1);
  const trace = () => ({ upper: border("upper"), lower: border("lower") });
  let lips = features ? trace() : undefined;
  return {
    head,
    lids: right ? [left, right] : [left],
    mouth,
    right: opposite,
    landmarks: {
      ...head.landmarks,
      get stomion(): AutoMovieVector3Tuple {
        centre ??= contact(0);
        return centre;
      },
      get cheilion(): AutoMovieVector3Tuple {
        cornerOfMouth ??= contact(1);
        return cornerOfMouth;
      },
      tragion: head.tragion,
      endocanthion,
      exocanthion,
    },
    get vermilion(): IHumanFace["vermilion"] {
      lips ??= trace();
      return lips;
    },
  };
}

/** Points of a border of the lips on each side of the midline. */
const BORDER: number = 12;
