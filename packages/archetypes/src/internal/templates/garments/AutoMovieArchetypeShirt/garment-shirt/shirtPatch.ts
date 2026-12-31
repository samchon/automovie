import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { chestPocket } from "./chestPocket";
import { shirtArmhole } from "./shirtArmhole";
import { shirtNeck } from "./shirtNeck";
import { shirtPocket } from "./shirtPocket";

/**
 * The chest pocket, a patch sewn to the left front by its sides and its bottom.
 * It is drawn in the chart of that front, so both read the same corners.
 */
export function shirtPatch(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  attachedWaist: boolean,
): IGarmentPart {
  const { depth, left } = params;
  const { seam, hem } = params.allowance;
  const pocket: AutoMovieArchetypeShirt.IPocket = chestPocket(params);
  // An estimate: the sewn edges are turned once, and the mouth twice. It changes how thick
  // and stiff the rim of the pocket is.
  const { pocket: sewn = 2, pocketMouth: mouth = 3 } = params.plies ?? {};
  return {
    figures: [
      { id: "pocket.width", value: { type: "product", values: ["left.chest.front", pocket.width] } },
      { id: "pocket.depth", value: { type: "product", values: [depth, pocket.depth] } },
      { id: "pocket.angle", value: pocket.angle },
    ],
    pieces: [
      {
        id: "breastPocket",
        grain: { x: 0, y: 1 },
        placement: {
          translation: {
            x: GARMENT_STAND.middle,
            y: { at: 0, plus: { hemLevel: 1 } },
            z: GARMENT_STAND.lapel,
          },
          around: "trunk",
          layer: 1,
        },
        points: [
          ...shirtNeck(params, left.shoulder, "front").points,
          ...shirtArmhole({ side: "left", face: "front", depth }),
          ...shirtPocket(params),
        ],
        runs: [
          { id: "inner", from: "pocketInner", allowance: seam },
          { id: "bottom", from: "pocketInnerLow", allowance: seam },
          { id: "outer", from: "pocketOuterLow", allowance: seam },
          {
            id: "mouth",
            from: "pocketOuter",
            allowance: hem,
            opening: "breastPocket.mouth",
          },
        ],
      },
    ],
    overlays: [
      {
        id: "breastPocket",
        runs: ["inner", "bottom", "outer"].map((edge) => ({
          panel: "breastPocket",
          edge,
          from: 0,
          to: 1,
        })),
        onto: {
          piece: "left.front",
          points: [
            "pocketInner",
            "pocketInnerLow",
            "pocketOuterLow",
            "pocketOuter",
          ],
        },
      },
    ],
    finishes: [
      { opening: "breastPocket", plies: sewn },
      { opening: "breastPocket.mouth", plies: mouth },
    ],
    sites: [
      {
        type: "socket",
        id: "leftPocketMouth",
        depth: { at: 0, plus: { "pocket.depth": 1 } },
        at: {
          type: "line",
          piece: "left.front",
          points: ["pocketOuter", "pocketInner"],
        },
      },
    ],
    limits: [
      ...(attachedWaist ? garmentLimits("allowance", params.allowance, ["hem"], {
        minimum: 0, reason: "the pocket mouth has a cut allowance",
      }) : []),
      ...garmentLimits("breastPocket", pocket, ["centre", "angle"], { reason: "a pocket has a place on the front" }),
      ...garmentLimits("breastPocket", pocket, ["width", "depth"], { above: 0, reason: "a measure is positive" }),
    ],
  };
}
