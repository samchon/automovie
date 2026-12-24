import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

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
 */
export function layHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[],
): Omit<IHumanFace, "sketches"> & { readonly head: IHumanHead; readonly lids: IHumanLidOpening } {
  const head: IHumanHead = layHumanHead(joints, measures, identity, notes);
  const lids: IHumanLidOpening = openHumanLids(joints.leftEye!, identity);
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
    lids,
    mouth,
    landmarks: {
      ...head.landmarks,
      stomion: contact(0),
      cheilion: contact(1),
      tragion: head.tragion,
      endocanthion: V.add(lids.eye, lids.margin(0, "upper")),
      exocanthion: V.add(lids.eye, lids.margin(1, "upper")),
    },
    vermilion: { upper: border("upper"), lower: border("lower") },
  };
}

/** Points of a border of the lips on each side of the midline. */
const BORDER: number = 12;
