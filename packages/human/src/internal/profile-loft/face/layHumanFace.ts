import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { matchHumanSides } from "../matchHumanSides";
import type { IHumanFace } from "./IHumanFace";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import { layHumanHead } from "./layHumanHead";
import { openHumanLids } from "./openHumanLids";

/**
 * Lay the head of one person with the openings of its eyes and its mouth, and
 * read its landmarks. Nothing is drawn yet.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the head does not reach.
 * @returns `lids` holds the opening of the left eye, and in the mirror that of the right one where it differs.
 */
export function layHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[],
): Omit<IHumanFace, "sketches"> & { readonly head: IHumanHead; readonly lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening] } {
  const head: IHumanHead = layHumanHead(joints, measures, identity, notes);
  const left: IHumanLidOpening = openHumanLids(joints.leftEye!, identity);
  const reflect = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [0 - x, y, z];
  const { eyePair } = identity.face;
  const other: AutoMovieVector3Tuple = reflect(joints.rightEye!);
  const right: IHumanLidOpening | null = matchHumanSides([joints.leftEye!, eyePair.left], [other, eyePair.right])
    ? null : openHumanLids(other, identity, "right");
  const corner = ({ eye, margin }: IHumanLidOpening, share: 0 | 1): AutoMovieVector3Tuple => V.add(eye, margin(share, "upper"));
  const mouth: IHumanMouth = closeHumanLips(head, identity);
  const contact = (side: number): AutoMovieVector3Tuple => [
    side * mouth.half,
    ...mouth.contact(side),
  ];
  const border = (lip: "upper" | "lower"): AutoMovieVector3Tuple[] => Array.from(
    { length: 2 * BORDER + 1 },
    (_, i) => {
      const side: number = i / BORDER - 1;
      return [side * mouth.half, ...mouth.border(Math.abs(side), lip)];
    },
  );
  return {
    head,
    lids: right ? [left, right] : [left],
    mouth,
    right: { endocanthion: reflect(corner(right ?? left, 0)), exocanthion: reflect(corner(right ?? left, 1)) },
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
