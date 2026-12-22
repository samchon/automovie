import type { IAutoMovieGarmentDeclaration, IAutoMovieGarmentSite } from "@automovie/interface";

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
 * The leaf starts turned down over the band. It shows its inner side, so its
 * sites are stated there.
 */
export function shirtCollar(
  params: Pick<
    Shirt.IParams,
    "left" | "right" | "torso" | "halfNeck" | "allowance" | "slope" | "segments"
  >,
  collar: Shirt.ICollar,
  /** How far both ends of the band lap past the centre front. */
  lap: number = 0,
): IGarmentPart {
  const { standHeight, leafWidth } = collar;
  const allowance: number = params.allowance.neck;
  const button: number = standHeight / 2;
  const { figures, unknowns, solve, seams } = fitCollar(params, "stand", "stand", lap > 0);
  // The turned leaf's edge starts as high above the neck's side points as the band
  // is wide, clear of the shoulders.
  const level = (above: number): IAutoMovieGarmentDeclaration.Coordinate =>
    ({ at: leafWidth + above, plus: { neckRise: 1 } });
  return {
    figures: [...figures, {
      id: "neckRise",
      value: {
        type: "product",
        values: [params.left.shoulder - params.halfNeck, { type: "tan", degrees: params.slope }],
      },
    }],
    unknowns,
    solve,
    pieces: [
      ...SIDES.map((side) =>
        collarFront({
          side,
          band: "stand",
          height: standHeight,
          level: level(0),
          allowance,
          opening: `${side}.placket`,
          sewn: true,
          lap,
          segments: params.segments,
        }),
      ),
      collarBack({
        id: "stand",
        height: standHeight,
        level: level(0),
        allowance,
        sewn: true,
      }),
      ...SIDES.map((side) =>
        collarFront({
          side,
          band: "leaf",
          height: leafWidth,
          level: level(standHeight),
          turned: true,
          allowance,
          angle: SIMON_COLLAR.angle,
          opening: "neck",
        }),
      ),
      collarBack({
        id: "leaf",
        height: leafWidth,
        level: level(standHeight),
        turned: true,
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
