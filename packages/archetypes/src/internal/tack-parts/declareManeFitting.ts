import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import type { ITackBearer } from "./ITackBearer";
import { placeOnBone } from "./placeOnBone";

/**
 * A handful of mane on the crest where the neck meets the withers.
 *
 * It stays on the trunk, so that a rider's fist does not follow the nodding neck.
 */
export function declareManeFitting(
  { figure }: Pick<ITackBearer, "figure">,
  { grip, run }: AutoMovieArchetypeEquid.IMane,
): IQuadrupedFitting {
  const { lean, radius } = figure.neck;
  const back: IStandingBodies.Measure = M.times(-1, lean);
  /** A place from the neck's root, in the neck's own axes. */
  const crest = (along: number): IStandingBodies.Point =>
    placeOnBone(
      figure,
      "neckRoot",
      pointAgainst(back, [0, along, M.times(-1, radius)]),
    );
  return {
    on: {
      trunk: {
        solids: {
          mane: {
            shape: roundRod(run, grip / 2),
            at: crest(-run / 2),
            turn: turnedFrame("x", lean),
            material: "fabric",
            weight: { type: "drawing" },
          },
        },
        sites: {
          mane: {
            at: crest(0),
            turn: turnAgainst(back, SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y),
            surface: { type: "span", length: run, radius: grip / 2 },
          },
        },
      },
    },
  };
}
