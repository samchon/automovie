import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";
import type { IHumanFace } from "./IHumanFace";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanEarHollow } from "./drawHumanEarHollow";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNostril } from "./drawHumanNostril";
import { layHumanFace } from "./layHumanFace";
import { shapeHumanEar } from "./shapeHumanEar";

/**
 * Draw the head of one person with its lids, lips, nostrils and ears from the
 * person's measures. The left ear and the left eye stand for both.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the head does not reach.
 */
export function drawHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[],
): IHumanFace {
  const { head, lids, ...face }: ReturnType<typeof layHumanFace> = layHumanFace(joints, measures, identity, notes);
  const ear: IHumanEar = shapeHumanEar(head, identity.earPair.left);
  return {
    ...face,
    sketches: {
      head: drawHumanHead(head, lids, face.mouth), earHollow: drawHumanEarHollow(ear),
      ear: { ...drawHumanEar(ear), half: identity.earPair.left.breadth / 2 },
      lids: { ...drawHumanLids(head, lids), half: lids.half[0] }, globe: drawHumanEyePocket(lids),
      nostril: { ...drawHumanNostril(head, identity.face.nose), half: identity.face.nose.width / 2 },
      lips: drawHumanLips(head, face.mouth), lipSlit: drawHumanLipSlit(face.mouth),
    },
  };
}
