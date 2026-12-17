import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { COAT_PARTNER_SETTLE } from "../wardrobe/COAT_PARTNER_SETTLE";
import { wardrobeCollar } from "../wardrobe/wardrobeCollar";
import type { CoatPartnerPhase } from "./CoatPartnerPhase";
import { prepareCoatPartnerJacket } from "./prepareCoatPartnerJacket";

export function coatPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoatPartner>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: IAutoMovieMotionHumanCoatPartner = context.params;
  if (params.partner === context.subject)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "partner",
      value: params.partner,
      reason: "a performer puts on its own jacket with wardrobe",
      fix: "name another performer as the partner",
    });
  const hold = admitHumanNumericRange("hold", params.hold, {
    kind: "range",
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "s",
  });
  if (!hold.success) return hold;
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
    return refuseHumanMotion({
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
  const collarAt: ReturnType<typeof wardrobeCollar> = wardrobeCollar(
    context,
    params.partner,
  );
  if (!collarAt.success) return collarAt;
  const collar: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: collarAt.value,
  };
  const offset: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareRelative>> =
    AutoMovieMotionHumanFrame.prepareRelative(context, { target: collar, in: chest })(
      0,
    );
  if (!offset.success) return withContactWarnings(offset, collarAt);
  const measured: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: collar,
    effector: { type: "held", prop: params.prop, site: "wear" },
  })(0);
  if (!measured.success) return withContactWarnings(measured, collarAt, offset);
  const reach: number = measured.value.travel;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<CoatPartnerPhase, "relax">> =
    AutoMovieMotionHumanPhases.sequenceResult<CoatPartnerPhase, "relax">(
      context,
      {
        phases: [
          {
            name: "approach",
            length: { type: "transport", reach },
            event: false,
          },
          {
            name: "collarReady",
            length: params.hold + COAT_PARTNER_SETTLE,
            fixed: true,
          },
          { name: "jacketWorn", length: { type: "transport", reach } },
        ],
        names: { end: "relax" },
      },
    );
  if (!timed.success)
    return withContactWarnings(timed, collarAt, offset, measured);
  const phases: IAutoMovieMotionHumanPhases<CoatPartnerPhase | "relax" | "start" | "end"> = timed.value;
  const place: IAutoMovieMotionHumanPartCustodyPlace<CoatPartnerPhase | "relax" | "start" | "end"> = {
    type: "custodyPlace",
    get props(): IAutoMovieMotionHumanPartCustodyPlace<CoatPartnerPhase | "relax" | "start" | "end">["props"] {
      return {
        prop: params.prop,
        side,
        target: {
          type: "wear",
          on: chest,
          offset: offset.value,
        },
        via: "wear",
        setback: 0,
        recourse: [],
        keep: { subjects: [{ type: "performer", subject: params.partner }] },
        start: "start",
        time: "collarReady",
        holdEnd: "jacketWorn",
        end: "end",
      };
    },
  };
  return withContactWarnings(
    prepareCoatPartnerJacket(context, { clocks: [phases], operands: [place] }),
    collarAt,
    offset,
    measured,
    timed,
  );
}
