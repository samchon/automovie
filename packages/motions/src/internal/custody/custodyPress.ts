import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBearing } from "../../authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { custodyMeasurePush } from "./custodyMeasurePush";

/** Bind the material and effort before placing a stationary palm bearing. */
export function custodyPress(
  context: IAutoMovieMotionHumanActionContext,
  load: IAutoMovieMotionHumanCustody.IPress,
): IAutoMovieMotionHumanCustody.IPreparedPress {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const effort: IAutoMovieMotionHumanCustodyPushed = requireHumanValidation(
    custodyMeasurePush(context, load),
  );
  if (load.handles.length === 2 && load.handles[0]!.site === load.handles[1]!.site)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "handles",
      value: load.handles,
      reason: "both open palms would bear at the same material point",
      fix: "give a separate material site for each palm",
    });
  const forward: IAutoMovieVector3 = AutoMovieMotionHumanFrame.floor(
    context.entry.posture.root,
    context.entry.posture.yaw,
  ).forward;
  const normal: IAutoMovieVector3 =
    load.direction === "pull"
      ? forward
      : AutoMovieEngineVector3.scale(forward, -1);
  const palms = load.handles.map(({ side, site }) => {
    AutoMovieMotionHumanEntry.free(context, { side, axis: `handles.${side}` });
    const face: IAutoMovieMotionHumanHand.IPalmSupportFace =
      AutoMovieMotionHumanHand.palmSupport(context, {
        target: { type: "site", entity: load.carrier, site },
        normal,
      });
    return {
      side,
      face,
      travel: AutoMovieMotionHumanFrame.prepareDistance(context, {
        from: { type: "link", link: `${side}Hand` },
        to: face.target,
      })(0),
    };
  });
  const aim: IAutoMovieMotionHumanPhasesAimed = {
    type: "aimed",
    reach: Math.max(...palms.map(({ travel }) => travel)),
    target: Math.min(...palms.map(({ face }) => face.width)),
  };
  return { aim, place };

  function place<Instant extends string>({
    phases,
    base,
    start,
    end,
  }: IAutoMovieMotionHumanCustody.IPressPlacement<Instant>): IAutoMovieMotionHumanPreparedPart {
    const contact: number = phases.time(start);
    const release: number = phases.time(end);
    if (!(0 < contact && contact < release && release < phases.end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "end",
        value: release,
        feasible: {
          kind: "range",
          minimum: contact,
          maximum: phases.end,
          unit: "s",
          open: "both",
        },
        reason: "the press needs time to approach, bear and return",
        fix: "name the contact and release strictly inside the action",
      });
    requireRestingSupports(context, load.carrier, phases.end);
    const entered: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base]);
    const trunk: IAutoMovieMotionHumanPreparedPart[] =
      effort.lean === 0
        ? []
        : [
            AutoMovieMotionHumanTrunk.lean(entered, {
              phases,
              start: "start",
              end: "end",
              rise: contact,
              fall: phases.end - release,
              toward: { type: "heading", azimuth: effort.lean < 0 ? 180 : 0 },
              angle: Math.abs(effort.lean),
            }),
          ];
    const leaning: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(entered, trunk);
    return joinHumanParts([
      ...trunk,
      ...palms.map(({ side, face }) =>
        AutoMovieMotionHumanBearing.bear(leaning, {
          phases,
          effector: { type: "hand", side, surface: "palm" },
          target: face.target,
          start,
          end,
          shape: "flat",
          exact: true,
          recourse: [],
        }),
      ),
    ]);
  }
}

function requireRestingSupports(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  duration: number,
): void {
  const filmEnd: number = context.offset + duration;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const declared = reader.prop;
  const still: boolean =
    reader.restsThrough?.(filmEnd) ??
    (declared.motion === undefined &&
      declared.poseAt === undefined &&
      declared.point === undefined &&
      declared.worn === undefined &&
      declared.mounted === undefined);
  if (!still)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "prop",
      value: prop,
      reason: "stationary pressure needs fixed material through the release",
      fix: "keep the prop stationary through the press and return",
    });
  const supports: Map<string, boolean> = new Map([[prop, still]]);
  for (const foot of ["leftFoot", "rightFoot"] as const) {
    const contact: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, foot);
    if (contact?.kind === "plant" && contact.support.kind === "ground") continue;
    if (contact?.kind === "plant" && contact.support.kind === "prop") {
      const subject: string = contact.support.subject;
      const fixed: boolean =
        supports.get(subject) ??
        context.prop(subject).restsThrough?.(filmEnd) ??
        false;
      supports.set(subject, fixed);
      if (fixed) continue;
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: foot,
      reason: "stationary pressure needs both feet planted on stationary supports",
      fix: "plant both feet on a fixed surface before pressing",
    });
  }
}
