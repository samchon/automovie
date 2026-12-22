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
 * All of it is cut as it stands above the neck. Turned over it shows its inner
 * side, so the sites are stated there.
 */
export function coatCollar(params: Coat.IParams): IGarmentPart {
  if (params.kind === "casualJacket") return shirtCollar(params, params.collar);
  const { width } = params.collar;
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
