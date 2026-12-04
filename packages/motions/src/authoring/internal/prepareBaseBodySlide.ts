import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

/** Keep an existing ground bearing as the Engine's Coulomb slide comes to rest. */
export function prepareBaseBodySlide<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISlide<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { entry, body } = context;
  const { part, phases } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  const friction: number = AutoMovieMotionHumanRefusal.Bound.above(
    "friction",
    props.friction,
    0,
  );
  if (!(0 <= start && start < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      reason: "the slide needs a nonempty interval inside the action",
      fix: "order start and end within the phases",
    });
  const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find((support): boolean =>
      support.support.kind === "ground" &&
      (part === "leftHip"
        ? support.region === "hipLeft"
        : part === "rightHip"
          ? support.region === "hipRight"
          : support.part === (part === "front" ? "chest" : part)),
    );
  if (
    bearing === undefined ||
    entry.base.kind !== (part === "seat" ? "seated" : "lying") ||
    (context.beneath?.length ?? 0) !== 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "part",
      value: part,
      reason: "the fixed-shape slide needs the named part already bearing on level ground",
      fix: "start the base slide from the displayed bearing posture",
    });
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const velocity: IAutoMovieVector3 = props.velocity ?? entry.velocity.linear;
  const prepared: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
    AutoMovieEnginePhysicalProp.slide({
      from: {
        position: pose.root,
        rotation: entry.pose.root?.rotation ?? humanPostureHeading(pose),
      },
      surface: {
        point: {
          x: pose.root.x,
          y: HumanSupportFrame.floor(body, entry),
          z: pose.root.z,
        },
        normal: { x: 0, y: 1, z: 0 },
        friction,
        resistance: 0,
      },
      velocity,
      start,
      end,
    });
  if (!prepared.success)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "velocity",
      value: velocity,
      reason: "the motion must stay tangent to the supporting plane",
      fix: "give a horizontal slide velocity",
    });
  const slide: AutoMovieEnginePhysicalProp.ISlidePlan = prepared.value;
  if (end < slide.rest)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      feasible: { kind: "range", minimum: slide.rest, maximum: null, unit: "s" },
      reason: "the authored window ends before friction stops the slide",
      fix: "end the window at or after the stop",
    });
  const terminal: IAutoMovieMotionHumanPosture = {
    ...pose,
    root: slide.at(slide.rest).transform.position,
  };
  return prepareHumanPlan({
    end: phases.end,
    events: [
      { name: "slide", time: start },
      { name: "stopped", time: slide.rest },
    ],
    contacts: [
      {
        kind: "bear",
        part: bearing.part,
        support: bearing.support,
        ...(bearing.region === undefined ? {} : { region: bearing.region }),
        start: 0,
        end: 1,
      },
    ],
    base: part === "seat" ? { kind: "seated" } : { kind: "lying" },
    hands: ["left", "right"],
    posture(t): IAutoMovieMotionHumanPosture {
      if (t <= start) return pose;
      if (t >= slide.rest) return terminal;
      return { ...pose, root: slide.at(t).transform.position };
    },
  });
}
