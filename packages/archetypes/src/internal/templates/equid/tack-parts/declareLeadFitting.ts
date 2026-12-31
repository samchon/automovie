import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { splayedFrame } from "../part-templates/splayedFrame";
import type { ITackBearer } from "./ITackBearer";
import { placeOnBone } from "./placeOnBone";

/**
 * A lead rope as the run that a handler holds beside the head on the animal's left, up toward
 * the halter's ring.
 *
 * The held run stays with the trunk and the ring goes with the head. The two sites
 * `lead` and `leadRing` are the endpoints for staging the rope.
 */
export function declareLeadFitting(
  { figure, fit }: ITackBearer,
  { grip }: AutoMovieArchetypeEquid.ILead,
): IQuadrupedFitting {
  const { diameter, ring, hand } = fit.lead;
  const { head, withers } = figure;
  const halter: IStandingBodies.Point = [MEASURE.times(ring.x, withers), 0, MEASURE.times(ring.z, withers)];
  const [x, y, z] = pointAgainst(head.lean, halter);
  // The rope's way from the hand to the ring, which lies above it.
  const [dx, dy, dz] = [MEASURE.less(halter[0], hand.x), MEASURE.times(-1, hand.y), MEASURE.less(halter[2], hand.z)];
  const upright: IStandingBodies.Measure = MEASURE.root(MEASURE.plus(MEASURE.times(dy, dy), MEASURE.times(dz, dz)));
  const rope = splayedFrame(
    MEASURE.arctangent(MEASURE.over(dz, dy)),
    MEASURE.times(-1, MEASURE.arctangent(MEASURE.over(dx, upright))),
  );
  return {
    on: {
      trunk: {
        sites: {
          lead: {
            at: placeOnBone(figure, "head", [hand.x, hand.y, hand.z]),
            turn: {
              turns: [...rope.turns, { axis: "z", degrees: 90 }, { axis: "x", degrees: 180 }],
            },
            holds: { turnX: { type: "open" } },
            surface: { type: "span", length: grip, radius: MEASURE.times(0.5, diameter) },
            material: "fabric",
          },
        },
      },
      head: {
        sites: {
          leadRing: {
            at: [x, MEASURE.plus(head.length, y), z],
            turn: turnAgainst(head.lean),
            holds: {},
            surface: { type: "point" },
          },
        },
      },
    },
  };
}
