import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { humanHeldGrip } from "../held-prop/humanHeldGrip";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { prepareHumanArticulatedToolTarget } from "../object-articulation/prepareHumanArticulatedToolTarget";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Fit one held tool to the material frame driven by its own turn. */
export function gripDriveTool<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IToolDrive<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, side, target, tool } = props;
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(context, side, tool.prop);
  if (target.entity === tool.prop)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "target.entity",
      value: target.entity,
      reason: "a held tool cannot drive its own mating frame",
      fix: "name the distinct prop the tool turns",
    });
  const engaged: number = phases.time(props.time);
  const turned: number = phases.time(props.holdEnd);
  const returned: number = phases.time(props.end);
  if (!(engaged < turned && turned < returned))
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "holdEnd",
      value: turned,
      reason: "the tool needs distinct engagement, turn and return instants",
      fix: "put holdEnd after engagement and before return",
    });
  const clearance: number = HumanMotionBound.least(
    "clearance",
    props.clearance,
    0,
    "m",
  );
  const { drive, posed } = prepareHumanArticulatedToolTarget(context, {
    target,
    start: engaged,
    end: turned,
    angle: props.angle,
  });
  const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
    posed,
    {
      phases,
      side,
      stages: [{
        type: "goal",
        goal: {
          target,
          effector: { type: "held", prop: tool.prop, site: tool.site },
          align: "frame",
          freedom: { type: "fixed" },
          track: "live",
          setback: clearance,
          retreat: clearance,
        },
        start: props.time,
        end: props.holdEnd,
        touch: true,
        fixedWrist: true,
      }],
      back: props.end,
      upright: props.end,
    },
  );
  return joinHumanParts([
    arm,
    prepareHumanPart({
      contacts: [humanHeldGrip(held)],
      holds: [humanHeldHold(context, held)],
      drives: [drive],
    }),
  ]);
}
