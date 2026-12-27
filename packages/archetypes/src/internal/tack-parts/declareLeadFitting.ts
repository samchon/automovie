import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { composedTurn } from "../part-templates/composedTurn";
import { splayedFrame } from "../part-templates/splayedFrame";
import type { ITackBearer } from "./ITackBearer";
import { placeOnBone } from "./placeOnBone";

/**
 * A lead rope as the run that a handler holds beside the head on the animal's left, up toward
 * the halter's ring.
 *
 * The held run stays with the trunk and the ring goes with the head. A part has no rope, so
 * what lies between the two is staged between the sites `lead` and `leadRing`.
 */
export function declareLeadFitting(
  { figure, fit }: ITackBearer,
  { grip }: AutoMovieArchetypeEquid.ILead,
): IQuadrupedFitting {
  const { diameter, ring, hand } = fit.lead;
  const { head, withers } = figure;
  const halter: IStandingBodies.Point = [M.times(ring.x, withers), 0, M.times(ring.z, withers)];
  const [x, y, z] = pointAgainst(head.lean, halter);
  // The rope's way from the hand to the ring, which lies above it.
  const [dx, dy, dz] = [M.less(halter[0], hand.x), -hand.y, M.less(halter[2], hand.z)];
  const upright: IStandingBodies.Measure = M.root(M.plus(dy * dy, M.times(dz, dz)));
  return {
    on: {
      trunk: {
        sites: {
          lead: {
            at: placeOnBone(figure, "head", [hand.x, hand.y, hand.z]),
            turn: composedTurn(
              splayedFrame(
                M.arctangent(M.over(dz, dy)),
                M.times(-1, M.arctangent(M.over(dx, upright))),
              ),
              SITE_FRAMES.OUT_POS_X_ALONG_POS_Y,
            ),
            surface: { type: "span", length: grip, radius: diameter / 2 },
            material: "fabric",
          },
        },
      },
      head: {
        sites: {
          leadRing: {
            at: [x, M.plus(head.length, y), z],
            turn: turnAgainst(head.lean, PART_FRAMES.IDENTITY),
            surface: { type: "point" },
          },
        },
      },
    },
  };
}
