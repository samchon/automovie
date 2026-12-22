import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGaitContact } from "../human-gait/IGaitContact";
import { prepareGuide } from "../human-gait/prepareGuide";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { measureStance } from "../human-support/measureStance";
import { trackStance } from "../human-support/trackStance";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IForceAnswer } from "./IForceAnswer";
import { prepareToppledBody } from "./prepareToppledBody";

/**
 * Show the answer that the clock has planned.
 *
 * The plan stands on the feet of the entered performance. Each foot of the
 * entered action keeps its offset from there, so a wider stance steps as wide.
 * A body that goes down leaves its feet where the plan ends and lies on the
 * floor from where the fall ends.
 */
export function prepareAnswerForce(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "answerForce" }>,
  rig: IRig, placement: Frame, entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, force } = action;
  const fail = (reason: string, kind: string = "base") => motionFailure("motion.answerForce", kind, part.props.start,
    "a measured standing entry", reason);
  if (!force || !rig.resolve || !rig.skeleton) return fail("The body has no measured answer.", "reference");
  if (row.entryBase !== "standing" && row.entryBase !== "leaning") return fail("The body does not stand on its feet.");
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
  const measure = measureStance({ rig, bones, root: placement });
  if (!measure) return fail("Both legs and soles must be measured.", "reference");
  const { entry, feet, body } = measure;
  const support = { kind: "ground" as const, height: placement.position.y };
  const { answer } = force;
  const still: IForceAnswer["plan"] = { seconds: row.interval.end - row.entry, end: entry.root, events: [],
    contacts: (["left", "right"] as const).map((side): IGaitContact =>
      ({ effector: `${side}Foot`, start: 0, end: row.interval.end - row.entry, place: entry.feet[side], turn: "held" })),
    guide: { type: "eased", knots: [{ second: 0, ...entry.root }] } };
  // A refused answer that the act may omit leaves the body standing.
  const plan: IForceAnswer["plan"] = !answer || answer.plan.seconds === 0 ? still : { ...answer.plan, contacts: answer.plan.contacts.map((contact) => {
    if (!contact.place || (contact.effector !== "leftFoot" && contact.effector !== "rightFoot")) return contact;
    const side = contact.effector === "leftFoot" ? "left" as const : "right" as const;
    const own: Frame = entry.feet[side];
    return { ...contact, place: contact.start === 0 ? own : { rotation: own.rotation,
      position: V.add(contact.place.position, V.subtract(own.position, answer.entry.feet[side].position)) } };
  }) };
  const reference = prepareStanceReference({ performer: row.performer, entry, feet, plans: [{
    start: row.entry, action: row.action, plan, guide: prepareGuide(plan.guide), support: () => support,
    // Perry and Burnfield's gait lift on Winter's segment lengths, as a share of the hip's height.
    lift: 0.063 * body.hipHeight,
  }] });
  const track: ISupportTrack = trackStance({ input: { bones, joints: entered, root: placement }, measure, reference,
    footfalls: [], knots: [row.entry + force.push] });
  if (!answer?.fall) return { success: true, value: track };

  // A blow at the start of the action leaves no time on the feet.
  const broken: number = row.entry + answer.plan.seconds;
  const down: number = broken + answer.fall.topple.seconds;
  const toppled = prepareToppledBody({ rig, root: placement, joints: entered, fall: answer.fall });
  if (typeof toppled === "string") return fail(toppled, "reference");
  const contacts: Reader.IContact[] = [...answer.plan.seconds > 0 ? track.contacts : [], ...toppled.rest.bearings.map(({ part: bearing, kind }): Reader.IContact => ({
    performer: row.performer, action: row.action, start: down, end: row.interval.end, kind, part: bearing,
    counterpart: null, support }))].filter((contact) => contact.start <= row.interval.end);
  return { success: true, value: { ...track, contacts, unbalanced: [{ start: broken, end: down }],
    knots: [...track.knots, broken, down],
    at: (second, left) => second < broken || (left && second === broken) ? track.at(second, left) : toppled.at(second - broken) } };
}
