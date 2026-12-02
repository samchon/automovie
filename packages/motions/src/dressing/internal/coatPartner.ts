import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetWorld,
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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { CoatPartnerData } from "./CoatPartnerData";
import { wardrobeCollar } from "./wardrobeCollar";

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
  if (params.partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "partner",
      value: params.partner,
      reason: "a performer puts on its own jacket with wardrobe",
      fix: "name another performer as the partner",
    });
  AutoMovieMotionHumanRefusal.Bound.above("hold", params.hold, 0, "s");
  const side: AutoMovieHumanSide =
    params.hand ??
    (context.entry.holds.right === params.prop ? "right" : "left");
  // The jacket is put on by its wear socket.
  if (
    context
      .prop(params.prop)
      .prop.affordances?.some(
        (point: IAutoMovieAffordance): boolean =>
          point.id === "wear" && point.kind === "socket",
      ) !== true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "opening",
      value: "wear",
      reason: "the wearable does not declare a compatible contact",
      fix: "declare the jacket's `wear` socket",
    });
  const chest: IAutoMovieMotionFrameTargetLink = {
    type: "link",
    entity: params.partner,
    link: "chest",
  };
  const collar: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: wardrobeCollar(context, params.partner),
  };
  const reach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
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
        start: "start",
        time: "collarReady",
        holdEnd: "jacketWorn",
        end: "end",
      }),
    ],
    decisive: "jacketWorn",
  };
}
