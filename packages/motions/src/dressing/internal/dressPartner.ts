import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Dress another performer: a ring onto a finger, a necklace at the nape, a
 * medal at the chest, a crown on a kneeling partner's head. The dresser's hand
 * carries the held item to the partner's region and lays it there, worn on the
 * bone under the region from its arrival (`AutoMovieMotionHumanCustody.place`,
 * a wear on the partner's site): the grip ends as the wear begins, so custody
 * passes from the hand to the partner's body without a gap or an overlap. The
 * item's `point` (its wear socket) lands on the region, or its origin; an item
 * laid on a region facing up, a crown, is set from above, palm down, and on any
 * other region the palm lays it against the region (the place's own attitude
 * rule). A region beyond the standing arm, a kneeling partner's crown, is
 * reached by the reach's recourse (a hinge at the hips first), so the dresser
 * keeps its standoff. The reach is aimed at the region; the hand stays the
 * named pause before it returns.
 *
 * Events: `stroke` as the item is worn, `relax` as the arm starts back;
 * `stroke` is decisive.
 *
 * Refusals: `participant` on `partner` for the performer itself; the place's
 * refusals of a hand not holding the item, a region the partner lacks and a
 * region out of reach.
 */
export const dressPartner: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDressPartner> =
  AutoMovieMotionHumanAuthoring.law({
    name: "dressPartner",
    interrupts: {},
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDressPartner>,
    ): IAutoMovieMotionHumanAuthoring.IAct => planDressPartner(context),
  });

/*
 * The dressing's act, with a slack tie from the worn item when it binds
 * (`bindPartner`).
 */
export function planDressPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDressPartner>,
  bond?: IAutoMovieMotionHumanCustody.IBond,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanDressPartner = context.params;
  if (params.partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: params.partner,
      reason: "a performer dresses itself with dress or wardrobe",
      fix: "name another performer as the partner",
    });
  const side: AutoMovieHumanSide = params.side ?? "right";
  const region: IAutoMovieMotionFrameTarget.ISite = {
    type: "site",
    entity: params.partner,
    site: params.region,
  };
  const reach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: region,
    seconds: 0,
    effector: {
      type: "held",
      prop: params.prop,
      ...(params.point === undefined ? {} : { site: params.point }),
    },
  }).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach, target: 0 },
          event: false,
        },
        {
          name: "stroke",
          length: AutoMovieMotionHumanPhases.pause(params.hold ?? "beat"),
        },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop: params.prop,
        side,
        target: { type: "wear", on: region },
        ...(params.point === undefined ? {} : { via: params.point }),
        ...(bond === undefined ? {} : { bond }),
        from: "start",
        at: "stroke",
        to: "end",
      }),
    ],
    decisive: "stroke",
  };
}
