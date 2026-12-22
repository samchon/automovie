import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitMotion } from "../human-gait/IGaitMotion";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import { prepareGuide } from "../human-gait/prepareGuide";
import { shiftGuide } from "../human-gait/shiftGuide";
import { soleHeading } from "../human-gait/soleHeading";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelPlan } from "./ITravelPlan";
import type { ITravelRequest } from "./ITravelRequest";

// Headings that differ only by the rounding of a turn read from a quaternion, degrees.
const LEVEL: number = 1e-9;

/** The walk of a follower, one with its leader's. */
interface IFollowedRoute {
  route: ITravelRequest["part"];
  travel: ITravelPlan;

  /** The film second at which the leader's route opens. */
  start: number;
}

/**
 * Walk in step with a partner at the distance that the link was entered with.
 *
 * Both walk one way, so the follower's soles and root are the leader's, moved by
 * that distance.
 */
export function followTravel(
  link: Extract<IHumanAction.Part, { type: "meetingLink" }>["props"],
  selection: Pick<IHumanSelection, "performer" | "against">,
  entry: IAutoMovieRigidTransform | undefined,
): IAutoMovieResult<IFollowedRoute, Registry.IRelative<string>, null> {
  const { partner, anchor, delay, compliance, start, end } = link;
  if (!entry || !anchor || partner === selection.performer || end === undefined)
    return motionFailure("motion.link", "reference", partner, "a placed follower and a distinct walking action",
      "The follower requires a partner action and two hold boundaries.");
  if (compliance || delay)
    return motionFailure("motion.link", "service", partner, "a shared rigid walk",
      "A delayed or compliant link requires a separate support clock.");
  const team: readonly IHumanAction[] = selection.against({ performer: partner, action: anchor })
    .filter((item: IHumanAction): boolean => item.travel !== undefined);
  const lead: IHumanAction | undefined = team[0];
  const route: ITravelRequest["part"] | undefined = lead?.parts.find((part): part is ITravelRequest["part"] => part.type === "travel");
  if (team.length !== 1 || !lead?.travel || !route || lead.travelOffset === undefined ||
      !lead.parts.some((part): boolean => part.type === "meetingLink" && part.props.role === "lead" &&
        part.props.partner === selection.performer && part.props.start === route.props.start && part.props.end === route.props.end))
    return motionFailure("motion.link", "reference", anchor, "one reciprocal lead on the partner's gait",
      "The follower has no matching lead and walking interval.", ["of"]);

  const { travel } = lead;
  const heading: number = soleHeading(travel.entry);
  function turns({ plan }: ITravelPlan["plans"][number]): boolean {
    const guide: (second: number) => IGaitMotion = prepareGuide(plan.guide);
    return plan.contacts.some((contact: IGaitContact): boolean => [contact.start, contact.end].some((second: number): boolean =>
      Math.abs(Math3.shortestDegrees(guide(second).heading - heading)) > LEVEL));
  }
  if (travel.plans.some(turns) || Math.abs(Math3.shortestDegrees(soleHeading(entry) - heading)) > LEVEL ||
      entry.position.y !== travel.entry.position.y)
    return motionFailure("motion.link", "service", anchor, "parallel actors on one floor",
      "A turning or stepped formation needs a separate route.");
  const apart: IAutoMovieVector3 = V.subtract(entry.position, travel.entry.position);
  function move(plan: IGaitPlan): IGaitPlan {
    return { ...plan, end: { ...plan.end, position: V.add(plan.end.position, apart) },
      contacts: plan.contacts.map((contact: IGaitContact): IGaitContact => !contact.place ? contact
        : { ...contact, place: { ...contact.place, position: V.add(contact.place.position, apart) } }),
      guide: shiftGuide(plan.guide, apart) };
  }
  const exit: IAutoMovieRigidTransform = { ...travel.exit, position: V.add(travel.exit.position, apart) };
  return { success: true, value: {
    start: lead.row.entry + lead.travelOffset,
    route: { type: "travel", props: { ...route.props, start, end, target: { type: "world", transform: { ...exit, rotation: Q.copy(exit.rotation) } } } },
    travel: { ...travel, entry, exit, plans: travel.plans.map((one): ITravelPlan["plans"][number] => ({ ...one, plan: move(one.plan) })),
      footfalls: travel.footfalls.map((footfall): ITravelPlan["footfalls"][number] =>
        ({ ...footfall, point: V.add(footfall.point, apart) })) },
  } };
}
