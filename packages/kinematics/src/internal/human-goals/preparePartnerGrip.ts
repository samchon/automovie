import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareReach } from "./prepareReach";

/** Across an arm the fingers follow its circumference. The palm follows
 * the same material station throughout the recipient's timed reaction.
 */
export function preparePartnerGrip(
  context: IGoalContext, meetings: MeetingFrames, row: Reader.IAction,
  grip: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
): IAutoMovieResult<{ arm: IGoalTrack; contact: Reader.IContact }, IAutoMovieCompilerFinding, null> {
  const { side, target, start, time, release, back } = grip;
  const partner = target.entity;
  if (!partner || partner === row.performer || target.type !== "site" ||
      (target.site !== "upperArmLeft" && target.site !== "upperArmRight") ||
      grip.take || grip.stages?.length || grip.along !== undefined || target.along || grip.offset ||
      grip.elbow || grip.digits || grip.beneath || grip.recourse?.length || grip.carrierRecourse?.length ||
      grip.arrive === "moving" || grip.place || grip.freedom || grip.grip || grip.use)
    return motionFailure("motion.grip", "service", partner ?? null, "a direct grip across the partner's upper arm",
      "This grip requires another contact or transfer law.");
  const arrival = row.instants.find((item) => item.name === time)?.filmSecond;
  const departure = row.instants.find((item) => item.name === release)?.filmSecond;
  const end = row.instants.find((item) => item.name === back)?.filmSecond;
  if (arrival === undefined || departure === undefined || end === undefined ||
      !(row.entry < arrival && arrival < departure && departure < end))
    return motionFailure("motion.grip", "timing", time, "one approach, grip and withdrawal",
      "The partner grip requires a complete contact window.");
  const rig = context.rigs.get(row.performer);
  const thumb = `${side}ThumbMetacarpal` as const;
  const bone = rig?.skeleton?.bones.find((item) => item.bone === thumb);
  const extension = (bone?.constraint ?? Range[thumb])?.flexion?.min;
  if (!bone || extension === undefined || extension >= 0)
    return motionFailure("motion.grip", "reference", side, "an opposable thumb",
      "The partner grip needs a measured thumb base.");
  // Open the web between thumb and index while the palm bears across
  // the arm. Rolling the wrist by the opposite angle preserves the
  // extended thumb's direction as the fingers turn onto the cylinder.
  const rotation = Q.multiply(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-extension),
    Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(side === "right" ? 90 : -90));
  const result = prepareReach(context, meetings, row, {
    side, start, back, stages: [{
      type: "goal", start: time, end: release, touch: true,
      goal: { effector: { type: "hand", side, surface: "palm" }, target, align: "contact",
        offset: { position: { x: 0, y: 0, z: 0 }, rotation }, track: "live", delay: 0 },
    }],
  });
  if (!result.success) return result;
  const collar = `${side}Shoulder` as const;
  const joint = rig?.skeleton?.bones.find((item) => item.bone === collar);
  const flexion = (joint?.constraint ?? Range[collar])?.flexion;
  const resolve = rig?.resolve;
  if (!joint || !flexion || !resolve || !rig?.skeleton)
    return motionFailure("motion.grip", "reference", side, "a measured shoulder and palm",
      "The gripping arm has no clavicle.");
  const skeleton = rig.skeleton.id;
  // Keep the shoulder halfway into its forward range, leaving room
  // to follow the returning arm as well as the pull.
  const spread = { bone: thumb, flexion: extension, abduction: 0, twist: 0 };
  const shoulder = { bone: collar, flexion: flexion.max / 2, abduction: 0, twist: 0 };
  return { success: true, value: {
    arm: {
      ...result.value, bearing: true,
      freeArm: { collar: true, thumb: true, arrival, release: departure, base: (instant) => context.base(row.performer, instant) },
      at(instant, owner) {
        const goal = result.value.at(instant, owner);
        if (!goal.success || !goal.value) return goal;
        const base = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
        const pose = { ...base, joints: [...base.joints.filter((item) => item.bone !== collar && item.bone !== thumb), shoulder, spread] };
        return { success: true, value: { ...goal.value, fitted: { pose, bones: resolve(pose) } } };
      },
    },
    contact: {
      performer: row.performer, action: row.action, part: `${side}Hand`,
      start: arrival, end: departure, kind: "grip", counterpart: partner,
      region: side === "left" ? "palmLeft" : "palmRight",
      support: { kind: "person", subject: partner, type: "region", region: target.site },
    },
  } };
}
