import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { collarBack } from "../garment-shirt/collarBack";
import { fitCollar } from "../garment-shirt/fitCollar";
import { shirtCollar } from "../garment-shirt/shirtCollar";
import { coatLapel } from "./coatLapel";

const SIDES = ["left", "right"] as const;

/**
 * What a coat has sewn to its neck. A casual jacket has the shirt's collar. The
 * other kinds have a lapel in each front and one collar behind that is sewn to
 * them from the neck up to the notch, as `SimpleLapel` in
 * `assets/garment_programs/collars.py` of maria-korosteleva/GarmentCode
 * `d449629979` (MIT, Maria Korosteleva) joins them.
 *
 * All of it starts standing above the neck and folds along one roll line, from the
 * edge of the front up to the stand's height at the shoulder and round behind the neck.
 * It then shows its inner side, so the sites are stated there.
 */
export function coatCollar(params: Coat.IParams): IGarmentPart {
  const lap: number = params.zip ? 0 : params.placket;
  if (params.kind === "casualJacket") return shirtCollar(params, params.collar, lap);
  const { width, standHeight } = params.collar;
  const notched = params.kind === "cardigan" ? undefined : params.collar;
  const gorge: number = width - (notched?.notch ?? 0);
  const allowance: number = params.allowance.neck;
  const { figures, unknowns, solve, seams } = fitCollar(params, "lapel", "collar");
  return {
    figures,
    unknowns,
    solve,
    pieces: [
      ...SIDES.map((side) =>
        coatLapel({
          side,
          width,
          gorge,
          tip: notched?.lapel,
          lap,
          allowance,
          segments: params.segments,
        }),
      ),
      collarBack({
        id: "collar",
        height: width,
        level: width,
        allowance,
        notch: notched?.notch,
      }),
    ],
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
          { x: { at: 0, plus: { [`${side}.neckFront`]: 1 } }, y: standHeight },
        ],
        degrees: 180,
      })),
      {
        id: "roll",
        piece: "collar",
        points: [
          { x: { at: 0, plus: { "left.neckBack": -1 } }, y: standHeight },
          { x: { at: 0, plus: { "right.neckBack": 1 } }, y: standHeight },
        ],
        degrees: 180,
      },
    ],
    sites: [
      ...(
        [
          // The chart of the back walks its top from the right shoulder.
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
      ...garmentLimits("collar", params.collar, ["width"], {
        above: 0,
        reason: "a collar stands up and turns down",
      }),
      {
        path: "collar.standHeight",
        value: standHeight,
        above: 0,
        below: gorge,
        reason: "the roll line crosses the seam of the collar and the lapel",
      },
      ...(notched === undefined
        ? []
        : [
            {
              path: "collar.notch",
              value: notched.notch,
              above: 0,
              below: width,
              reason: "the collar is sewn to the lapel below its notch",
            },
            {
              path: "collar.lapel",
              value: notched.lapel,
              above: gorge,
              reason: "a lapel's point stands out past its seam",
            },
          ]),
    ],
  };
}
