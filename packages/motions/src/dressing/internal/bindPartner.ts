import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanBindPartnerLink,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanBinding } from "../../law/internal/admitHumanBinding";
import { planDressPartner } from "./planDressPartner";

/*
 * Bind another performer with a held restraint: handcuffs closed on a wrist and
 * linked to the other wrist, a rope round the ankles, a wrist tied to a
 * chair's back rail. The binder carries the restraint to the partner's region
 * and lays it there as a dressing does (`dressPartner`), worn on the bone under
 * the region from its arrival, with a slack tie
 * (`AutoMovieMotionHumanCustody.place`'s `bond`) to the link's other end: the
 * partner's other region's bone, or a scene target. The performance then keeps
 * the bound parts within the slack until a later grip takes the restraint off.
 *
 * Events: `stroke` as the restraint is worn, `relax` as the arm starts back.
 *
 * Refusals: `parameter` on `link.slack` for a negative slack and on
 * `link.region` for a link to the bone the restraint is worn on; the
 * dressing's refusals.
 */
export const bindPartner: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBindPartner> =
  AutoMovieMotionHumanAuthoring.law({
    name: "bindPartner",
    interrupts: {},
    plan: planBindPartner,
  });

function planBindPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBindPartner>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const link: IAutoMovieMotionHumanBindPartnerLink = admitHumanBinding.partner(
    context.params.link,
  );
  if (link.slack < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "link.slack",
      value: link.slack,
      reason: "a binding's slack is a length of zero or more",
      fix: "give the chain's or the rope's free length in metres",
    });
  const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
    context.performer(context.params.partner).body.surfaces.regions;
  const worn: AutoMovieHumanoidBone = regions[context.params.region].bone;
  if (link.type === "region" && regions[link.region].bone === worn)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "link.region",
      value: link.region,
      reason: "the linked region lies on the bone the restraint is worn on",
      fix: "link a region of another limb, such as the other wrist",
    });
  const to: IAutoMovieMotionFrameTarget =
    link.type === "region"
      ? {
          type: "link",
          entity: context.params.partner,
          link: regions[link.region].bone,
        }
      : AutoMovieMotionHumanFrame.of(context, { target: link.target });
  return planDressPartner(context, { to, length: link.slack });
}
