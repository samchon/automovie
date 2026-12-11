import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { floor as humanSupportFrameFloor } from "../carrier-support/human-support-frame/floor";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareSlideGroundArrival } from "./prepareSlideGroundArrival";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Keep an existing ground bearing as the Engine's Coulomb slide comes to rest. */
export function prepareBaseBodySlide<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISlide<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { entry, body } = context;
  const { part, phases } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  const friction: number = HumanMotionBound.above(
    "friction",
    props.friction,
    0,
  );
  if (!(0 <= start && start < end && end <= phases.end))
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "end",
      value: end,
      reason: "the slide needs a nonempty interval inside the action",
      fix: "order start and end within the phases",
    });
  const entered: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find((support): boolean =>
      support.support.kind === "ground" &&
      (part === "leftHip"
        ? support.region === "hipLeft"
        : part === "rightHip"
          ? support.region === "hipRight"
          : support.part === (part === "front" ? "chest" : part)),
    );
  const arrival = props.approach === undefined
    ? undefined
    : prepareSlideGroundArrival(context, part, phases.time(props.approach), start);
  if (arrival === undefined && (
    entered === undefined ||
    entry.base.kind !== (part === "seat" ? "seated" : "lying") ||
    (context.beneath?.length ?? 0) !== 0
  ))
    throw createHumanMotionAbort({
      kind: "base",
      axis: "part",
      value: part,
      reason: "the fixed-shape slide needs the named part already bearing on level ground",
      fix: "start the base slide from the displayed bearing posture",
    });
  const bearing: Pick<IAutoMovieMotionHumanContactWindow, "part" | "support" | "region" | "material"> =
    arrival?.contact ?? entered!;
  const pose: IAutoMovieMotionHumanPosture = arrival?.posture ?? prepareHumanBeneath(context)(0);
  const velocity: IAutoMovieVector3 = arrival?.velocity ?? props.velocity ?? entry.velocity.linear;
  const rotation: IAutoMovieQuaternion = arrival === undefined && entry.pose.root !== null
    ? entry.pose.root.rotation
    : humanPostureHeading(pose);
  const prepared: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
    AutoMovieEnginePhysicalProp.slide({
      from: {
        position: pose.root,
        rotation,
      },
      surface: {
        point: {
          x: pose.root.x,
          y: humanSupportFrameFloor(body, entry),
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
  if (!prepared.success) {
    const finding = prepared.errors[0]!;
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: finding.axis,
      value: finding.value,
      feasible: finding.feasible,
      reason: finding.reason,
      fix: finding.fix,
    });
  }
  const slide: AutoMovieEnginePhysicalProp.ISlidePlan = prepared.value;
  if (end < slide.rest)
    throw createHumanMotionAbort({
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
        start: arrival === undefined ? 0 : start / phases.end,
        end: 1,
        ...(arrival?.contact.material === undefined ? {} : { material: arrival.contact.material }),
      },
    ],
    base: part === "seat" ? { kind: "seated" } : { kind: "lying" },
    hands: ["left", "right"],
    posture(t): IAutoMovieMotionHumanPosture {
      if (t <= start) return pose;
      if (t >= slide.rest) return terminal;
      return { ...pose, root: slide.at(t).transform.position };
    },
  }, arrival === undefined ? undefined : {
    name: "base.slide.arrival",
    channels: HUMAN_CHANNEL_ORDER,
    start,
    end: phases.end,
  });
}
