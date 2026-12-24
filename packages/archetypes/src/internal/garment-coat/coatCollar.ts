import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { collarBack } from "../garment-shirt/collarBack";
import { fitCollar } from "../garment-shirt/fitCollar";
import { shirtCollar } from "../garment-shirt/shirtCollar";
import { coatLapel } from "./coatLapel";
import { coatNeck } from "./coatNeck";
import { coatNotchedCollar } from "./coatNotchedCollar";

const SIDES = ["left", "right"] as const;

/**
 * What a coat has sewn to its neck: the shirt's collar, or a lapel in each front and
 * one collar behind that is sewn to them. A shawl collar meets them at the
 * shoulders. A notched one runs on down the fronts and meets them at its notch.
 *
 * All of it starts standing above the neck and folds along one roll line, from the
 * edge of the front up to the stand's height at the shoulder and round behind the neck.
 * It then shows its inner side, so the sites are stated there.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/jaeger/src/undercollar.mjs`
 *   68-71: a collar of cloth, undercollar and canvas.
 */
export function coatCollar(params: Coat.IParams): IGarmentPart {
  const lap: number = params.zip ? 0 : params.placket;
  const neck = coatNeck(params);
  if (neck.type === "stand")
    return shirtCollar(params, neck.params.collar, lap);
  const { width, standHeight } = neck.params.collar;
  const notched: Coat.ITailored | null =
    neck.type === "notched" ? neck.params : null;
  const { figures, unknowns, solve, seams } = fitCollar(
    params,
    "lapel",
    "collar",
    !!notched,
  );
  const behind = (
    side: "left" | "right",
  ): IAutoMovieGarmentDeclaration.IPoint => ({
    x: { at: 0, plus: { [`${side}.neckBack`]: side === "left" ? -1 : 1 } },
    y: standHeight,
  });
  return {
    figures: [
      ...figures,
      // The neckline runs straight, and its last stretch is cut on the facing.
      // The neckline's lowest place is found again here from the pieces, where
      // the front's point `facing` lies.
      ...(notched ? [{ id: "gorgeLowest", value: {
        type: "product" as const, values: [notched.frontDrop, (params.halfNeck - params.placket) / (params.halfNeck + lap)],
      } }] : []),
    ],
    unknowns,
    solve,
    pieces: [
      ...SIDES.map((side) => coatLapel(neck.params, side, lap)),
      notched ? coatNotchedCollar(notched, lap)
        : collarBack({ id: "collar", height: width, level: width, allowance: params.allowance.neck }),
    ].map((piece) => ({ ...piece, plies: params.plies?.collar ?? (notched ? PLIES : 1) })),
    seams: [
      ...seams,
      sewRuns("left.gorge", "left.lapel", "collar", ["gorge"], ["left"]),
      sewRuns("right.gorge", "collar", "right.lapel", ["right"], ["gorge"]),
    ],
    folds: [
      ...SIDES.map((side) => ({
        id: `${side}.roll`,
        piece: `${side}.lapel`,
        points: [
          { x: 0, y: 0 },
          notched ? "roll" : { x: { at: 0, plus: { [`${side}.neckFront`]: 1 } }, y: standHeight },
        ],
        degrees: 180,
      })),
      {
        id: "roll",
        piece: "collar",
        points: [
          ...(notched ? ["left.roll"] : []), behind("left"), behind("right"), ...(notched ? ["right.roll"] : []),
        ],
        degrees: 180,
      },
    ],
    sites: [
      ...(
        [
          // The chart of the collar walks its top from the right end.
          ["collarRight", "collar", "top", 0, 1 / 4],
          ["collarBack", "collar", "top", 1 / 4, 3 / 4],
          ["collarLeft", "collar", "top", 3 / 4, 1],
          ["lapelLeft", "left.lapel", "outer", 0, 1],
          ["lapelRight", "right.lapel", "outer", 0, 1],
        ] as const
      ).map(
        ([id, piece, run, from, to]): IAutoMovieGarmentSite => ({
          type: "ledge",
          id,
          side: "inner",
          at: { type: "run", piece, run, from, to },
        }),
      ),
    ],
    limits: [
      ...garmentLimits("collar", neck.params.collar, ["width"], {
        above: 0,
        reason: "a collar stands up and turns down",
      }),
      {
        path: "collar.standHeight",
        value: standHeight,
        above: 0,
        below: width,
        reason: "the collar turns down below its edge",
      },
      ...(notched
        ? [
            {
              path: "collar.gorge",
              value: notched.collar.gorge,
              above: 0,
              below: "gorgeLowest",
              reason: "the lapel meets the collar between the neck and the facing",
            },
            {
              path: "collar.notch",
              value: notched.collar.notch,
              above: 0,
              below: notched.collar.lapel,
              reason: "the collar is sewn to the lapel below its notch",
            },
          ]
        : []),
    ],
  };
}

/** The cloth, its facing and the canvas between them, as the source's cut lists state. */
const PLIES: number = 3;
