import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { SIMON_COLLAR } from "./SIMON_COLLAR";
import { collarBack } from "./collarBack";
import { collarFront } from "./collarFront";
import { fitCollar } from "./fitCollar";

const SIDES = ["left", "right"] as const;

/**
 * A standing band with one button and a leaf on top of it, each of a back and
 * two fronts that meet at the shoulders.
 *
 * Both are parts of one neck as in `designs/simon` of freesewing/freesewing
 * `8a8de5a271` (MIT, Joost De Cock), its leaf with the front edges of
 * `collar.mjs` 34-43. They are cut straight, as GarmentCode's band is, and not
 * curved as `simon` cuts its own.
 *
 * The leaf starts standing above the band and folds down over it. It then shows
 * its inner side, so its sites are stated there.
 */
export function shirtCollar(
  params: Pick<
    Shirt.IParams,
    "left" | "right" | "torso" | "halfNeck" | "allowance"
  >,
  collar: Shirt.ICollar,
): IGarmentPart {
  const { standHeight, leafWidth } = collar;
  const allowance: number = params.allowance.neck;
  const button: number = standHeight / 2;
  const { figures, unknowns, solve, seams } = fitCollar(params, "stand", "stand");
  return {
    figures,
    unknowns,
    solve,
    pieces: [
      ...SIDES.map((side) =>
        collarFront({
          side,
          band: "stand",
          height: standHeight,
          level: standHeight,
          allowance,
          opening: `${side}.placket`,
          sewn: true,
          button,
        }),
      ),
      collarBack({
        id: "stand",
        height: standHeight,
        level: standHeight,
        allowance,
        sewn: true,
      }),
      // As far above the band as the band is above the shoulders.
      ...SIDES.map((side) =>
        collarFront({
          side,
          band: "leaf",
          height: leafWidth,
          level: 3 * standHeight,
          allowance,
          angle: SIMON_COLLAR.angle,
          opening: "neck",
        }),
      ),
      collarBack({
        id: "leaf",
        height: leafWidth,
        level: 3 * standHeight,
        allowance,
      }),
    ],
    seams: [
      ...seams,
      ...["stand", "leaf"].flatMap((band) => [
        sewRuns(`left.${band}`, `left.${band}`, band, ["side"], ["left"]),
        sewRuns(`right.${band}`, band, `right.${band}`, ["right"], ["side"]),
      ]),
      ...SIDES.flatMap((side) => [
        sewRuns(
          `${side}.foldFront`,
          `${side}.leaf`,
          `${side}.stand`,
          ["bottom"],
          ["top"],
        ),
        sewRuns(
          `${side}.foldBack`,
          "leaf",
          "stand",
          [`bottom.${side}`],
          [`top.${side}`],
        ),
      ]),
    ],
    // The leaf turns down over the stand along the seam between them.
    folds: [
      ...SIDES.map((side) => ({
        id: `${side}.fold`,
        piece: `${side}.leaf`,
        points: [
          { x: 0, y: 0 },
          { x: { at: 0, plus: { [`${side}.neckFront`]: 1 } }, y: 0 },
        ],
        degrees: 180,
      })),
      {
        id: "fold",
        piece: "leaf",
        points: [
          { x: { at: 0, plus: { "left.neckBack": -1 } }, y: 0 },
          { x: { at: 0, plus: { "right.neckBack": 1 } }, y: 0 },
        ],
        degrees: 180,
      },
    ],
    closures: [
      {
        id: "collar",
        left: { panel: "left.stand", point: { x: 0, y: button } },
        right: { panel: "right.stand", point: { x: 0, y: button } },
      },
    ],
    sites: [
      ...(
        [
          ["collarLeft", "left.leaf"],
          ["collarRight", "right.leaf"],
          ["collarBack", "leaf"],
        ] as const
      ).map(
        ([id, piece]): IAutoMovieGarmentSite => ({
          type: "ledge",
          id,
          side: "inner",
          at: { type: "run", piece, run: "top" },
        }),
      ),
      {
        type: "ledge",
        id: "topButton",
        at: { type: "run", piece: "left.stand", run: "front" },
      },
    ],
    limits: garmentLimits("collar", collar, ["standHeight", "leafWidth"], {
      above: 0,
      reason: "a collar stands up and turns down",
    }),
  };
}
