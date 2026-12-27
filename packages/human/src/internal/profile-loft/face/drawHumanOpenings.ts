import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { applyHumanEarPlate } from "./applyHumanEarPlate";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNose } from "./drawHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { humanEarFactory } from "./humanEarFactory";
import type { layHumanFace } from "./layHumanFace";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";
import { shapeHumanEar } from "./shapeHumanEar";

/** Complete the head sketch with its paired parts, nose, lips and cuts in drawing order. */
export function drawHumanOpenings(
  drawn: IHumanSkinSketch, { head, lids, mouth }: ReturnType<typeof layHumanFace>, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[], forms?: Pick<IHumanSkinForms, "ear">,
  ears?: IAutoMovieHumanParts["ears"], factories?: IAutoMovieHumanPartFactories,
  accuracy: number = HUMAN_SKIN_ACCURACY, features?: ReturnType<typeof prepareHumanFeatures>,
): Readonly<Record<string, IHumanSkinSketch>> {
  const { earPair } = identity;
  const drawEar = (side: "left" | "right"): Readonly<Record<"ear" | "earHollow", IHumanSkinSketch>> => {
    const selection = ears?.[side] ?? { factory: "anatomical", revision: HUMAN_EAR_FACTORIES.anatomical!.revision };
    const builder = humanEarFactory(selection.factory, factories)!;
    const measurements = earPair[side];
    const report = (note: IAutoMovieConstructionDiagnostic): void => {
      notes.push(side === "right" ? { ...note, node: note.node + ".right" } : note);
    };
    const profile: IHumanEar = builder.prepare({
      side, measurements, selection, accuracyMm: 1000 * accuracy,
      tragion: head.tragion, skull: head.side,
      anatomical: (outline) => shapeHumanEar(head, measurements, forms?.ear, outline, selection.reach?.length, report),
      report,
    });
    const plate = selection.plate ? applyHumanEarPlate(profile, selection.plate) : profile;
    const { ear, earHollow } = drawHumanEar(plate, selection.reach?.length, report);
    return { ear: { ...ear, half: measurements.breadth / 2 }, earHollow };
  };
  const closed = (cut: IHumanSkinSketch): boolean =>
    cut.detail > 0 && cut.rows.length >= 2 && cut.rows[0]!.length >= 3 &&
    cut.rows.every((row: IHumanSkinSketch["rows"][number]): boolean => row.length === cut.rows[0]!.length) && !!cut.start && !!cut.end;
  const pocket = (own: IHumanLidOpening, side: "left" | "right"): IHumanSkinSketch =>
    features?.draw("socket", side, own, (): IHumanSkinSketch => drawHumanEyePocket(own), closed) ?? drawHumanEyePocket(own);
  const nostril = (side: "left" | "right"): IHumanSkinSketch => {
    const anatomical = (): IHumanSkinSketch => drawHumanNostril(head.nose);
    const cut: IHumanSkinSketch = features?.draw("nostril", side, head, anatomical, closed) ?? anatomical();
    return { ...cut, half: head.nose.half };
  };
  const [left, right] = lids;
  return {
    head: drawn,
    ...drawEar("left"),
    ...(sameContour(ears?.left, ears?.right) && matchHumanSides(earPair.left, earPair.right)
      ? {} : nameHumanRightParts(drawEar("right"))),
    lids: { ...drawHumanLids(head, left), half: left.half[0] },
    globe: pocket(left, "left"),
    ...(right && { "lids.right": { ...drawHumanLids(head, right), half: right.half[0] } }),
    ...((right || features?.has("socket")) && { "globe.right": pocket(right ?? left, "right") }),
    ...drawHumanNose(head.nose),
    nostril: nostril("left"),
    ...(features?.has("nostril") && { "nostril.right": nostril("right") }),
    lips: drawHumanLips(head, mouth),
    lipSlit: drawHumanLipSlit(mouth),
  };
}

/** Factory controls are authored values. Even a submillimetre difference is intentional. */
function sameContour(left?: IAutoMovieHumanParts.IEar, right?: IAutoMovieHumanParts.IEar): boolean {
  // A supplied builder reads the side even when both declarations are equal.
  if (left && !Object.hasOwn(HUMAN_EAR_FACTORIES, left.factory)) return false;
  if (left === right) return true;
  if (left?.plate || right?.plate) return false;
  if (!left || !right) return (left ?? right)?.factory === "anatomical";
  if (left?.factory !== right?.factory || left?.revision !== right?.revision) return false;
  const a = left?.reach;
  const b = right?.reach;
  return a === b || (a !== undefined && b !== undefined &&
    a.length === b.length && a.every((value, i) => Object.is(value, b[i])));
}
