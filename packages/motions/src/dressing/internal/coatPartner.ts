import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { HumanBound } from "../../law/internal/HumanBound";
import { requireOtherPerformer } from "../../touch/internal/requireOtherPerformer";
import { CoatPartnerData } from "./CoatPartnerData";
import { wardrobeCollar } from "./wardrobeCollar";
import { wardrobeHands } from "./wardrobeHands";

export const coatPartner: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCoatPartner> =
  AutoMovieMotionHumanAuthoring.law({
    name: "coatPartner",
    interrupts: {
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: planCoatPartner,
  });

function planCoatPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoatPartner>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanCoatPartner = context.params;
  requireOtherPerformer(
    context.subject,
    params.partner,
    "a performer puts on its own jacket with wardrobe",
  );
  HumanBound.above("hold", params.hold, 0, "s");
  const side: AutoMovieHumanSide =
    params.hand ??
    (context.entry.holds.right === params.prop ? "right" : "left");
  wardrobeHands.site(context.prop(params.prop).prop, "wear", "socket");
  const chest: IAutoMovieMotionFrameTarget.ILink = {
    type: "link",
    entity: params.partner,
    link: "chest",
  };
  const collar: IAutoMovieMotionFrameTarget.IWorld = {
    type: "world",
    transform: wardrobeCollar(context, params.partner),
  };
  const reach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: `${side}Arm`,
    side,
    target: collar,
    seconds: 0,
    effector: { type: "held", prop: params.prop, site: "wear" },
  }).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach },
          event: false,
        },
        {
          name: "collarReady",
          length: params.hold + CoatPartnerData.SETTLE,
          fixed: true,
        },
        { name: "jacketWorn", length: { type: "transport", reach } },
      ],
      names: { end: "relax" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop: params.prop,
        side,
        target: {
          type: "wear",
          on: chest,
          offset: AutoMovieMotionHumanFrame.relative(context, {
            target: collar,
            in: chest,
            seconds: 0,
          }),
        },
        via: "wear",
        setback: 0,
        recourse: [],
        keep: { subjects: [{ type: "performer", subject: params.partner }] },
        from: "start",
        at: "collarReady",
        until: "jacketWorn",
        to: "end",
      }),
    ],
    decisive: "jacketWorn",
  };
}
