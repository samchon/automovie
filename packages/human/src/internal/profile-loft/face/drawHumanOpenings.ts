import type {
  AutoMovieVector2Tuple,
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
import { type IHumanNostrilSketch, alignHumanNostril } from "./alignHumanNostril";
import { applyHumanEarPlate } from "./applyHumanEarPlate";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNose } from "./drawHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { fitsHumanOpening } from "./fitsHumanOpening";
import { humanEarFactory } from "./humanEarFactory";
import type { layHumanFace } from "./layHumanFace";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanLidCurves } from "./prepareHumanLidCurves";
import { shapeHumanEar } from "./shapeHumanEar";

/** Complete the head sketch with its paired parts, nose, lips and cuts in drawing order. */
export function drawHumanOpenings(
  drawn: IHumanSkinSketch, { head, lids, mouth }: ReturnType<typeof layHumanFace>, identity: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[], forms?: Pick<IHumanSkinForms, "ear">,
  ears?: IAutoMovieHumanParts["ears"], factories?: IAutoMovieHumanPartFactories,
  accuracy: number = HUMAN_SKIN_ACCURACY, features?: ReturnType<typeof prepareHumanFeatures>,
): Readonly<Record<string, IHumanSkinSketch>> {
  const { earPair } = identity;
  const drawEar = (
    side: "left" | "right",
  ): Readonly<Record<keyof ReturnType<typeof drawHumanEar>, IHumanSkinSketch>> => {
    const selection = ears?.[side] ??
      { factory: "anatomical", revision: HUMAN_EAR_FACTORIES.anatomical!.revision };
    const builder = humanEarFactory(selection.factory, factories);
    const measurements = earPair[side];
    const report = (note: IAutoMovieConstructionDiagnostic): void => {
      notes.push(
        side === "right" ? { ...note, node: note.node + ".right" } : note,
      );
    };
    const measured = (): IHumanEar => shapeHumanEar(head, measurements, forms?.ear, undefined, undefined, report);
    let original: IHumanEar | undefined;
    let supplied: boolean = !Object.hasOwn(HUMAN_EAR_FACTORIES, selection.factory);
    let plate = selection.plate;
    let knots: number | undefined = selection.reach?.length;
    const unavailable = (reason: string): IHumanEar => {
      report({
        node: "ear", contract: "requested ear profile",
        detail: `${selection.factory}@${selection.revision} could not draw the ear. ${reason} Kept the measured profile.`,
      });
      supplied = false;
      plate = undefined;
      knots = undefined;
      return original ?? measured();
    };
    const prepare = (): IHumanEar => {
      if (!builder || builder.revision !== selection.revision)
        return unavailable(builder ? `The registered revision is ${builder.revision}.` : "No matching builder is registered.");
      let measuring: boolean = false;
      try {
        return builder.prepare({
          side, measurements, selection, accuracyMm: 1000 * accuracy, tragion: head.tragion, skull: head.side,
          anatomical: (outline) => {
            measuring = true;
            const profile = outline || knots !== undefined
              ? shapeHumanEar(head, measurements, forms?.ear, outline, knots, report)
              : original ??= measured();
            measuring = false;
            return profile;
          },
          report,
        });
      } catch (error) {
        if (!supplied || measuring || !(error instanceof RangeError)) throw error;
        return unavailable(error.message);
      }
    };
    const draw = (profile: IHumanEar) => drawHumanEar(
      plate ? applyHumanEarPlate(profile, plate) : profile, knots, report, supplied, forms?.ear,
      measurements.breadth / 2,
    );
    const trace = (profile: IHumanEar): ReturnType<typeof drawHumanEar> => {
      if (!supplied) return draw(profile);
      // A replacement may supply a function for each contour. Its first
      // invalid section may only become known while tracing the helix.
      try {
        const pair = draw(profile);
        for (const sketch of Object.values(pair)) {
          if (!Number.isFinite(sketch.detail) || !sketch.start?.every(Number.isFinite) ||
            !sketch.end?.every(Number.isFinite) ||
            sketch.rows.some((row) => row.some((point) => !point.every(Number.isFinite))))
            throw new RangeError("A traced ear section is not finite.");
        }
        return pair;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return draw(unavailable(error.message));
      }
    };
    return trace(prepare());
  };
  const pocket = (
    own: IHumanLidOpening,
    side: "left" | "right",
  ): IHumanSkinSketch =>
    features?.draw("socket", side, own, (): IHumanSkinSketch => drawHumanEyePocket(own),
      (cut) => fitsHumanOpening(cut, own.eye, [0, 0, 1], -1)) ?? drawHumanEyePocket(own);
  const nostril = (side: "left" | "right") => {
    let original: IHumanSkinSketch | undefined;
    const anatomical = (): IHumanSkinSketch => original ??= drawHumanNostril(head.nose);
    let outer = head.nose.nostril.outer;
    let profile = head.nose.nostril.profile;
    const cut: IHumanSkinSketch = features!.draw("nostril", side, head, anatomical, (
      part,
    ) => {
      const { nostril: { left, ahead, tilt, rear }, out, place } = head.nose;
      const centre = place(left, ahead, tilt * (ahead - rear));
      if (!fitsHumanOpening(part, centre, [0, -out[1], -out[2]], 1, tilt))
        return false;
      // A change at the dome must not reshape the wing. Only the
      // opening itself constrains the free blade, in left coordinates.
      const rim = part.rows[1]!;
      const measured = original?.rows[1];
      if (rim !== measured) {
        if (rim.some(([x]) => x <= 0 || x >= head.nose.half)) return false;
        const nominal = measured !== undefined && rim.length === measured.length && rim.every(([x, y, z], i) => {
          const point = measured[i]!;
          return x === point[0] && y === point[1] && z === point[2];
        });
        if (!nominal) {
          outer = rim.reduce((edge, [x]) => Math.max(edge, x), 0);
          profile = rim.map(([x, y, z]): AutoMovieVector2Tuple => [
            (y - centre[1]) * out[2] - (z - centre[2]) * out[1], x - left,
          ]);
        }
      }
      return true;
    });
    const measured = head.nose.nostril.profile;
    const passage: IHumanNostrilSketch = {
      ...cut, half: head.nose.half,
      ...(profile !== measured && { basalColumns: alignHumanNostril(profile, measured) }),
    };
    return { cut: passage, outer, profile };
  };
  const [left, right] = lids;
  const curves = prepareHumanLidCurves(right !== undefined);
  return {
    head: drawn,
    ...drawEar("left"),
    ...(sameContour(ears?.left, ears?.right) && matchHumanSides(earPair.left, earPair.right, "authored")
      ? {} : nameHumanRightParts(drawEar("right"))),
    lids: { ...drawHumanLids(head, left, curves, notes), half: left.half[0] },
    globe: pocket(left, "left"),
    ...(right && { "lids.right": { ...drawHumanLids(head, right, curves, notes, "lids.right"), half: right.half[0] } }),
    ...((right || features?.has("socket")) && { "globe.right": pocket(right ?? left, "right") }),
    ...(features?.has("nostril")
      ? drawHumanNose(head.nose, () => ({ left: nostril("left"), right: nostril("right") }))
      : { ...drawHumanNose(head.nose), nostril: drawHumanNostril(head.nose) }),
    lips: drawHumanLips(head, mouth, (0.4 / 25) * mouth.half, (note) => notes.push(note)),
    lipSlit: drawHumanLipSlit(mouth, identity.face.mouth.dentition?.upperLipThickness),
  };
}

/** Factory controls are authored values. Even a submillimetre difference is intentional. */
function sameContour(
  left?: IAutoMovieHumanParts.IEar,
  right?: IAutoMovieHumanParts.IEar,
): boolean {
  // A supplied builder reads the side even when both declarations are equal.
  if (left && !Object.hasOwn(HUMAN_EAR_FACTORIES, left.factory)) return false;
  if (left === right) return true;
  if (left?.plate || right?.plate) return false;
  if (!left || !right) {
    const one = left ?? right;
    return one?.factory === "anatomical" && one.revision === HUMAN_EAR_FACTORIES.anatomical!.revision && !one.reach;
  }
  if (left?.factory !== right?.factory || left?.revision !== right?.revision)
    return false;
  const a = left?.reach;
  const b = right?.reach;
  return a === b || (a !== undefined && b !== undefined &&
    a.length === b.length && a.every((value, i) => Object.is(value, b[i])));
}
