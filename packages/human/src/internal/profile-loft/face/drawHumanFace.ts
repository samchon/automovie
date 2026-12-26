import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanFace } from "./IHumanFace";
import type { IHumanLidOpening } from "./IHumanLidOpening";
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
 * person's measures. An ear or an eye of the right side is drawn by itself only
 * where it differs from the left one.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the head does not reach.
 */
export function drawHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[], forms?: Pick<IHumanSkinForms, "head" | "ear">,
  ears?: IAutoMovieHumanParts["ears"],
): IHumanFace {
  const { head, lids, ...face }: ReturnType<typeof layHumanFace> = layHumanFace(joints, measures, identity, notes, forms?.head);
  const { earPair } = identity;
  const drawEar = (side: "left" | "right"): Readonly<Record<"ear" | "earHollow", IHumanSkinSketch>> => {
    const selection = ears?.[side];
    const contour = selection && HUMAN_EAR_FACTORIES[selection.factory]!.prepare(selection);
    const ear: IHumanEar = shapeHumanEar(head, earPair[side], forms?.ear, contour);
    return { ear: { ...drawHumanEar(ear), half: earPair[side].breadth / 2 }, earHollow: drawHumanEarHollow(ear) };
  };
  const drawEye = (own: IHumanLidOpening): Readonly<Record<"lids" | "globe", IHumanSkinSketch>> =>
    ({ lids: { ...drawHumanLids(head, own), half: own.half[0] }, globe: drawHumanEyePocket(own) });
  const [left, right] = lids;
  return {
    ...face,
    sketches: {
      head: drawHumanHead(head, lids, face.mouth),
      ...drawEar("left"),
      ...(sameContour(ears?.left, ears?.right) && matchHumanSides(earPair.left, earPair.right)
        ? {} : nameHumanRightParts(drawEar("right"))),
      ...drawEye(left), ...(right && nameHumanRightParts(drawEye(right))),
      nostril: { ...drawHumanNostril(head, identity.face.nose), half: identity.face.nose.width / 2 },
      lips: drawHumanLips(head, face.mouth), lipSlit: drawHumanLipSlit(face.mouth),
    },
  };
}

/** Factory controls are authored values. Even a submillimetre difference is intentional. */
function sameContour(left?: IAutoMovieHumanParts.IEar, right?: IAutoMovieHumanParts.IEar): boolean {
  if (left === right) return true;
  if (!left || !right) return (left ?? right)?.factory === "anatomical";
  if (left?.factory !== right?.factory || left?.revision !== right?.revision) return false;
  const a = left?.reach;
  const b = right?.reach;
  return a === b || (a !== undefined && b !== undefined &&
    a.length === b.length && a.every((value, i) => Object.is(value, b[i])));
}
