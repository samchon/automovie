import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { joinHumanParts } from "../../part-composition/joinHumanParts";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import type { IOverHeadRoute } from "./IOverHeadRoute";
import { prepareCustodyShare } from "../../prepared-tracks/prepareCustodyShare";
import { prepareHumanOverHeadBrace } from "../../prepared-track-sampling/prepareHumanOverHeadBrace";
import { prepareHumanOverHeadRoute as prepareRoute } from "./prepareHumanOverHeadRoute";
import { prepareHumanReachHelmetCapture } from "./prepareHumanReachHelmetCapture";
import { prepareHumanReachNeckLoop } from "./prepareHumanReachNeckLoop";

/** Prepare shell removal or the appropriate overhead placement. */
export function prepareHumanReachOverHead<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant> | IAutoMovieMotionHumanPlaceOverHead.IReach<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if ("type" in props) return prepareHumanReachNeckLoop(context, props);
  if (props.direction === "off") return removeHelmet(context, props);
  const lifted: number = props.phases.time(props.times.lifted);
  const placed: number = props.phases.time(props.times.placed);
  const release: number = props.phases.time(props.times.release);
  if (lifted <= 0 || placed <= lifted || release < placed || release > props.phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: [lifted, placed, release],
      reason: "the shell must lift, descend, then release within the action",
      fix: "order lifted, placed and release, with time for the lift and descent",
    });
  const route: IOverHeadRoute = prepareRoute(context, props);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: lifted, fixed: true, event: false },
      { name: "lifted", length: placed - lifted, fixed: true, event: false },
      { name: "placed", length: release - placed, fixed: true, event: false },
      {
        name: "release",
        length: props.phases.end - release,
        fixed: true,
        event: false,
      },
    ],
  });
  const bearing: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share(
    context,
    {
      phases,
      prop: props.prop,
      frame: { type: "world", transform: IDENTITY },
      holders: [
        { side: route.side, site: route.hold.id, end: "release" },
        {
          side: route.other,
          site: route.brace.id,
          ...(route.bothHeld ? {} : { start: "lifted" }),
          end: "release",
        },
      ],
      path: [
        { time: "start", pose: route.entry },
        { time: "lifted", pose: route.lifted },
        { time: "placed", pose: route.placed },
      ],
    },
  );
  return joinHumanParts([
    ...(route.bothHeld ? [] : [prepareHumanOverHeadBrace(context, route.other, route.lifted, lifted, bearing)]),
    bearing,
    prepareHumanPart({
      events: [
        { name: "lifted", time: lifted },
        { name: "placed", time: placed },
        { name: "release", time: release },
      ],
      wears: [
        {
          prop: props.prop,
          bone: "head",
          start: release / props.phases.end,
          ...(props.partner === undefined ? {} : { wearer: props.partner }),
        },
      ],
    }),
  ]);
}

/** Start the rigid course exactly where the two fitted hands take the shell. */
function removeHelmet<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const route: ReturnType<typeof prepareHumanReachHelmetCapture> =
    prepareHumanReachHelmetCapture(context, props);
  const bearing: IAutoMovieMotionHumanPreparedPart = prepareCustodyShare(
    context,
    {
      phases: props.phases,
      prop: props.prop,
      frame: { type: "world", transform: IDENTITY },
      holders: [
        { side: "left", site: route.brace.id, start: props.times.placed },
        { side: "right", site: route.hold.id, start: props.times.placed },
      ],
      path: [
        { time: props.times.placed, pose: route.seated },
        { time: props.times.lifted, pose: route.raised },
      ],
    },
    route,
  );
  return {
    ...bearing,
    events: [
      { name: "capture", time: route.capture },
      { name: "lifted", time: route.lifted },
      { name: "carried", time: route.carried },
    ],
  };
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
