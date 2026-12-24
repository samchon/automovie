import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";

/** Translate the leader's footfall stations. The follower still fits its own legs and plants. */
export function followTravelClock(
  link: Extract<IHumanAction.Part, { type: "meetingLink" }>["props"],
  selection: IHumanSelection,
  entry?: Frame,
): IAutoMovieResult<{
  route: Extract<IHumanAction.Part, { type: "travel" }>;
  travel: ITravelClock;
  start: number;
}, Registry.IRelative<string>, null> {
  const { partner, anchor, delay, compliance, start, end } = link;
  if (!entry || !anchor || partner === selection.performer || end === undefined)
    return motionFailure("motion.link", "reference", partner, "a placed follower and a distinct walking action",
      "The follower requires a partner action and two hold boundaries.");
  if (compliance || (delay !== undefined && delay !== 0))
    return motionFailure("motion.link", "service", partner, "a shared rigid walk",
      "A delayed or compliant link requires a separate support clock.");
  const team = selection.against({ performer: partner, action: anchor }).filter(
    (item) => item.travel,
  );
  const lead = team[0];
  const route = lead?.parts.find((part) => part.type === "travel");
  if (team.length !== 1 || !lead?.travel || !route || lead.travelOffset === undefined ||
      !lead.parts.some((part) => part.type === "meetingLink" && part.props.role === "lead" &&
        part.props.partner === selection.performer && part.props.start === route.props.start &&
        part.props.end === route.props.end))
    return motionFailure("motion.link", "reference", anchor, "one reciprocal lead on the partner's gait",
      "The follower has no matching lead and walking interval.", ["of"]);
  const clock = lead.travel;
  if (
    clock.spans ||
    Q.angle(entry.rotation, clock.entry.rotation) !== 0 ||
    entry.position.y !== clock.entry.position.y
  )
    return motionFailure("motion.link", "service", anchor, "parallel actors on one floor",
      "A turning or stepped formation needs a separate route.");
  const delta = V.subtract(entry.position, clock.entry.position);
  const exit = {
    position: V.add(clock.exit.position, delta),
    rotation: entry.rotation,
  };
  const travel = {
    ...clock,
    entry,
    exit,
    footfalls: clock.footfalls.map((step) => ({
      ...step,
      point: V.add(step.point, delta),
    })),
  };
  return {
    success: true,
    value: {
      route: {
        type: "travel",
        props: {
          ...route.props,
          start,
          end,
          target: { type: "world", transform: exit },
        },
      },
      travel,
      start: lead.row.entry + lead.travelOffset,
    },
  };
}
