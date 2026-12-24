import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";
import type { IHumanFace } from "./IHumanFace";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import { drawHumanConcha } from "./drawHumanConcha";
import { drawHumanConchaBack } from "./drawHumanConchaBack";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanHelix } from "./drawHumanHelix";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNostril } from "./drawHumanNostril";
import { layHumanHead } from "./layHumanHead";
import { openHumanLids } from "./openHumanLids";
import { shapeHumanEar } from "./shapeHumanEar";

/** Points of a border of the lips on each side of the midline. */
const BORDER: number = 12;

/**
 * Draw the head of one person with its lids, lips, nostrils and ears from the
 * person's measures.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 */
export function drawHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
): IHumanFace {
  const head: IHumanHead = layHumanHead(joints, measures, identity);
  const lids: IHumanLidOpening = openHumanLids(joints.leftEye!, identity);
  const mouth: IHumanMouth = closeHumanLips(head, identity);
  const contact = (side: number): AutoMovieVector3Tuple => [side * mouth.half, ...mouth.contact(side)];
  const border = (lip: "upper" | "lower"): AutoMovieVector3Tuple[] => Array.from({ length: 2 * BORDER + 1 }, (_, i) => {
    const side: number = i / BORDER - 1;
    return [side * mouth.half, ...mouth.border(Math.abs(side), lip)];
  });
  const ear: IHumanEar = shapeHumanEar(head.tragion, identity.earPair.left);
  const beside = (back: number, up: number): number => {
    const [, height, ahead] = ear.place(back, up, 0);
    return head.side(height, ahead) - head.tragion[0];
  };
  const { landmarks } = head;
  return {
    sketches: {
      head: drawHumanHead(head, lids, mouth), ear: drawHumanEar(ear, beside), helix: drawHumanHelix(ear, beside),
      concha: drawHumanConcha(ear), conchaBack: drawHumanConchaBack(ear),
      lids: drawHumanLids(head, lids), globe: drawHumanEyePocket(lids),
      nostril: drawHumanNostril(head), lips: drawHumanLips(head, mouth), lipSlit: drawHumanLipSlit(mouth),
    },
    landmarks: {
      ...landmarks, stomion: contact(0), cheilion: contact(1), tragion: head.tragion,
      endocanthion: V.add(lids.eye, lids.margin(0, "upper")), exocanthion: V.add(lids.eye, lids.margin(1, "upper")),
    },
    mouth,
    vermilion: { upper: border("upper"), lower: border("lower") },
  };
}
