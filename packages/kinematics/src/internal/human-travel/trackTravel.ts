import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { IGaitStance } from "../human-gait/IGaitStance";
import type { IStanceFoot } from "../human-gait/IStanceFoot";
import type { IStancePlan } from "../human-gait/IStancePlan";
import type { IStanceReference } from "../human-gait/IStanceReference";
import type { IStanceSole } from "../human-gait/IStanceSole";
import { assembleGait } from "../human-gait/assembleGait";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { measureStance } from "../human-support/measureStance";
import { trackStance } from "../human-support/trackStance";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelPlan } from "./ITravelPlan";
import type { ITravelPose } from "./ITravelPose";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const TIP: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });

/** A plan on the film clock. */
interface ILaid {
  start: number;
  plan: IGaitPlan;
  lift: number;

  /** Seconds from the route's start to the plan's; absent where the body stands beside the route. */
  opened?: number;
}

/**
 * Read the plan of a route as the poses and contacts of its action.
 *
 * The plan was laid from the resting stance. The body leaves the soles that it
 * really stands on, and what its root misses fades until the first foot lands.
 * It stands before the route opens and after it has arrived.
 *
 * The arms swing against the legs by how far one foot is ahead of the other, so
 * they rest where the feet stand level.
 *
 * @param offset Seconds from the action's entry to the route's start.
 * @param platform What the feet bear on; the ground when absent.
 */
export function trackTravel(
  plan: ITravelPlan, input: Pick<ISupportInput, "row" | "rig" | "bones" | "joints" | "root" | "end">, offset: number,
  platform?: Reader.IContact["support"],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, joints, bones, end } = input;
  const { action, performer, interval, occurrence } = row;
  const measure: IStanceMeasure | undefined = measureStance(input);
  if (!measure)
    return motionFailure("motion.travel", "reference", action, "two measured legs and soles",
      "The steps need the legs, the soles and the breadth of the foot.");
  const { entry, feet, body } = measure;
  const { carriage, footfalls } = plan;

  function stand(from: IGaitStance, seconds: number): IGaitPlan {
    return assembleGait({ entry: from, body, steps: [], seconds, events: [] });
  }
  // In the order in which the clock sums an instant, so both name the same film second.
  function film(second: number): number {
    return row.entry + (offset + second);
  }
  const opens: number = film(0), arrives: number = film(plan.seconds);
  const laid: ILaid[] = plan.plans.map(({ start, plan: own, lift }, k: number): ILaid => ({
    start: film(start), opened: start, lift, plan: k ? own : { ...own, contacts: own.contacts.map((contact: IGaitContact): IGaitContact =>
      contact.start === 0 ? { ...contact, place: entry.feet[contact.effector === "leftFoot" ? "left" : "right"] } : contact) },
  }));
  if (opens > interval.start) laid.unshift({ start: interval.start, plan: stand(entry, opens - interval.start), lift: 0 });
  if (end > arrives) {
    function last(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
      return laid.at(-1)!.plan.contacts.filter((contact: IGaitContact): boolean =>
        contact.effector === `${side}Foot`).at(-1)?.place ?? entry.feet[side];
    }
    laid.push({ start: arrives, lift: 0, plan: stand({ root: plan.plans.at(-1)!.plan.end, feet: { left: last("left"), right: last("right") } },
      end - arrives) });
  }
  const plans: IStancePlan[] = laid.map(({ start, plan: own, lift, opened }: ILaid, k: number): IStancePlan => ({ start, plan: own, lift, action,
    // A plan ends exactly where the next one starts, though their sums may round apart.
    film: (second: number): number | undefined => second === own.seconds ? laid[k + 1]?.start
      : opened === undefined ? undefined : film(opened + second),
    support: ({ on, place }: IGaitContact): Reader.IContact["support"] => on !== undefined ? { kind: "prop", subject: on }
      : platform ?? (place ? { kind: "ground", frame: place } : { kind: "ground" }) }));
  const bare: IStanceReference = prepareStanceReference({ performer, entry, feet, plans });

  /** How much of the carriage the body has taken on: all of it from the first landing to the last step. */
  function share(second: number): number {
    const opening = footfalls[0], closing = footfalls.at(-1);
    if (!opening || !closing) return 0;
    const time: number = second - opens;
    return Ease.smootherstep(Math3.clamp((time - opening.leave) / (opening.time - opening.leave), 0, 1)) *
      (1 - Ease.smootherstep(Math3.clamp((time - closing.leave) / (closing.time - closing.leave), 0, 1)));
  }
  const reference: IStanceReference = !carriage.heels ? bare : {
    ...bare,
    contacts: bare.contacts.map((contact: Reader.IContact): Reader.IContact => ({ ...contact, kind: "pivot", socket: "ball" })),
    foot: (side: AutoMovieHumanSide, second: number, limit?: "left" | "right"): IStanceSole =>
      raiseHeel(bare.foot(side, second, limit), feet[side], carriage.heels * share(second)),
  };
  const track: ISupportTrack = trackStance({ input, measure, reference, knots: footfalls.flatMap(({ leave, time }): number[] => [film(leave), film(time)]),
    footfalls: footfalls.map(({ time, side, point }, k: number): Reader.IFootfall => ({
      id: JSON.stringify([performer, action, occurrence.path, occurrence.iterations, k]),
      performer, filmSecond: film(time), foot: `${side}Foot`, point, velocity: ORIGIN,
    })) });

  // The longest that one foot gets ahead of the other.
  const stride: number = footfalls.reduce((most: number, { point }, k: number): number =>
    k ? Math.max(most, V.horizontalDistance(point, footfalls[k - 1]!.point)) : most, body.spacing);
  function entered(bone: IAutoMovieJointPose["bone"]): IAutoMovieJointPose {
    return joints.find((joint: IAutoMovieJointPose): boolean => joint.bone === bone) ?? { bone, flexion: 0, abduction: 0, twist: 0 };
  }
  function at(second: number, left: boolean): ITravelPose {
    const pose: ITravelPose = track.at(second, left);
    const part: number = share(second);
    if (part === 0) return pose;
    const { shoulder, flexion, abduction, elbow, bend, lean, rise, bob } = carriage;
    const forward: IAutoMovieVector3 = V.fromHeading(reference.root(second, left ? "left" : "right").heading);
    const ahead: number = Math3.clamp(
      V.dot(V.subtract(pose.limbs.rightLeg!.point, pose.limbs.leftLeg!.point), forward) / stride, -1, 1);
    const arms: IAutoMovieJointPose[] = (["left", "right"] as const).flatMap((side: AutoMovieHumanSide): IAutoMovieJointPose[] => {
      if (!bones[Index[`${side}UpperArm`]] || !bones[Index[`${side}LowerArm`]]) return [];
      const swing: number = side === "left" ? ahead : -ahead;
      const upper: IAutoMovieJointPose = entered(`${side}UpperArm`), lower: IAutoMovieJointPose = entered(`${side}LowerArm`);
      const bent: number = lower.flexion ?? 0;
      return [
        { ...upper, flexion: (upper.flexion ?? 0) + part * (flexion + shoulder * swing), abduction: (upper.abduction ?? 0) + part * abduction },
        // An elbow bends no farther back than straight.
        { ...lower, flexion: Math.max(0, bent + part * (Math.max(elbow, bent) - bent + bend * swing)) },
      ];
    });
    const joined: ITravelPose = { ...pose, joints: [...pose.joints, ...arms] };
    if (!lean && !rise && !bob) return joined;
    // The body rides highest as the feet pass and lowest between both of them.
    const height: number = part * (rise + bob * (1 - 2 * ahead * ahead));
    // The trunk leans about the line through both hips, so the hips stay over the legs.
    const { position, rotation } = pose.root;
    const hips: IAutoMovieVector3 = V.scale(V.add(feet.left.hip, feet.right.hip), 0.5);
    const leant: IAutoMovieQuaternion = Q.multiply(rotation, TIP(part * lean));
    const line: IAutoMovieVector3 = V.add(position, Q.rotateVector(rotation, hips));
    return { ...joined, velocity: null, root: { rotation: leant,
      position: V.add(V.subtract(line, Q.rotateVector(leant, hips)), { x: 0, y: height, z: 0 }) } };
  }
  return { success: true, value: {
    at, airborne: listFlights(track.contacts),
    contacts: track.contacts.filter((contact: Reader.IContact): boolean => contact.start <= interval.end)
      .map((contact: Reader.IContact): Reader.IContact => contact.end <= interval.end ? contact : { ...contact, end: interval.end }),
    footfalls: track.footfalls.filter((footfall: Reader.IFootfall): boolean => footfall.filmSecond <= interval.end),
    knots: [...new Set([interval.start, ...track.knots.filter((second: number): boolean => second <= interval.end), interval.end])]
      .sort((a: number, b: number): number => a - b),
  } };
}

/** Lift the heel about the ball until the toes bend by at least an angle. */
function raiseHeel(sole: IStanceSole, { ankle: own, ball }: IStanceFoot, degrees: number): IStanceSole {
  const { ankle, toes, bears, point } = sole;
  const more: number = degrees - toes;
  if (more <= 0) return sole;
  const about: IAutoMovieVector3 = Rigid.prepareLocalPoint(own)(ball);
  const rotation: IAutoMovieQuaternion = Q.multiply(Q.multiply(Q.multiply(ankle.rotation, Q.inverse(own.rotation)), TIP(more)), own.rotation);
  return { ...sole, toes: degrees, point: bears ? about : point, ankle: { rotation,
    position: V.subtract(Rigid.preparePoint(ankle)(about), Q.rotateVector(rotation, about)) } };
}

/** The intervals in which no foot bears. */
function listFlights(contacts: readonly Reader.IContact[]): Reader.IAction["interval"][] {
  const flights: Reader.IAction["interval"][] = [];
  let borne: number = Infinity;
  for (const { start, end } of contacts) {
    if (start > borne) flights.push({ start: borne, end: start });
    borne = borne === Infinity ? end : Math.max(borne, end);
  }
  return flights;
}
