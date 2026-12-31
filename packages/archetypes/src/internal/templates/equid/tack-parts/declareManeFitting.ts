import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { MEASURE } from "../authored-measures/MEASURE";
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
  const back: IStandingBodies.Measure = MEASURE.times(-1, lean);
  /** A place from the neck's root, in the neck's own axes. */
  const crest = (along: IStandingBodies.Measure): IStandingBodies.Point =>
    placeOnBone(
      figure,
      "neckRoot",
      pointAgainst(back, [0, along, MEASURE.times(-1, radius)]),
    );
  return {
    on: {
      trunk: {
        solids: {
          mane: {
            shape: roundRod(run, MEASURE.times(0.5, grip)),
            at: crest(MEASURE.times(-0.5, run)),
            turn: turnedFrame("x", lean),
            material: "fabric",
            weight: { type: "drawing" },
            sites: {
              mane: {
                at: [0, MEASURE.times(0.5, run), 0],
                turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
                holds: { turnX: { type: "open" } },
                surface: { type: "span", length: run, radius: MEASURE.times(0.5, grip) },
              },
            },
          },
        },
      },
    },
  };
}
