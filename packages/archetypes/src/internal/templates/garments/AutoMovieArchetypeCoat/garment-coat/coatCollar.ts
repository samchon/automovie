import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { collarBack } from "./collarBack";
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
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): a collar of cloth,
 *   undercollar and canvas
 */
export function coatCollar(
  params: AutoMovieArchetypeCoat.IParams<IAutoMovieGarmentDeclaration.Formula>,
  lap?: number,
): IGarmentPart {
  const neck = coatNeck(params);
  if (neck.type === "stand")
    return AutoMovieArchetypeShirt.collar({
      body: params,
      collar: neck.params.collar,
      ...(lap === undefined ? {} : { lap }),
    });
  const { width, standHeight } = neck.params.collar;
  const notched: AutoMovieArchetypeCoat.ITailored<IAutoMovieGarmentDeclaration.Formula> | null =
    neck.type === "notched" ? neck.params : null;
  const { figures, unknowns, solve, seams } = AutoMovieArchetypeShirt.fitCollar({
    body: params,
    front: "lapel",
    back: "collar",
    down: !!notched,
  });
  const edge = { at: 0, plus: { "lapel.edge": 1 } };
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
      { id: "lapel.edge", value: { type: "product", values: [-1, lap ?? 0] } },
      { id: "lapel.origin", value: { type: "sum", values: [GARMENT_STAND.middle, "lapel.edge"] } },
      ...(notched ? [
        { id: "gorgeLowest", value: {
          type: "product" as const, values: [notched.frontDrop, {
            type: "quotient" as const,
            numerator: garmentDifference(params.halfNeck, params.placket),
            denominator: { type: "sum" as const, values: [params.halfNeck, lap ?? 0] },
          }],
        } },
        { id: "gorge.length", value: garmentDifference(notched.collar.lapel, notched.collar.notch) },
        { id: "gorge.angle", value: notched.collar.notchAngle ?? 45 },
      ] : []),
    ],
    unknowns,
    solve,
    pieces: [
      ...SIDES.map((side) => coatLapel(neck.params, side, edge)),
      notched ? coatNotchedCollar(notched, edge)
        : collarBack({ id: "collar", height: width, level: width, allowance: params.allowance.neck }),
    ].map((piece) => ({ ...piece, plies: params.plies?.collar ?? (notched ? PLIES : 1) })),
    seams: [
      ...seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "left.gorge",
        a: "left.lapel",
        b: "collar",
        runs: ["gorge"],
        others: ["left"],
      }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "right.gorge",
        a: "collar",
        b: "right.lapel",
        runs: ["right"],
        others: ["gorge"],
      }).seams!,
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
          ["rightCollar", "collar", "top", 0, 1 / 4],
          ["backCollar", "collar", "top", 1 / 4, 3 / 4],
          ["leftCollar", "collar", "top", 3 / 4, 1],
          ["leftLapel", "left.lapel", "outer", 0, 1],
          ["rightLapel", "right.lapel", "outer", 0, 1],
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
