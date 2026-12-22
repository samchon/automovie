import { AutoMovieHumanDefaultHumanoidRom as Rom, AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieMotionHumanFingerJoint as Joint,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { prepareEnvelope } from "./prepareEnvelope";

const AXES = ["flexion", "abduction", "twist"] as const;

interface IOverlay extends prepareEnvelope.IOutput {
  readonly weight: number;
  readonly joints: ReadonlyMap<Bone, readonly [number, number, number]>;
}

/**
 * Prepare the finger shapes that actions lay over a hand, whatever the body and
 * the hand's own actions do. They turn nothing but the joints they name, so they
 * are laid last, over the wrists and fingers that everything else has settled.
 *
 * @param props.contacts Every contact of the film. A hand on anything takes no shape.
 * @returns `apply` lays the shapes of the listed performers over a settled pose.
 */
export function prepareFingerOverlay(
  props: prepareFingerOverlay.IProps,
): IAutoMovieResult<prepareFingerOverlay.IOutput, IAutoMovieCompilerFinding, null> {
  const { actions, contacts, rigs, interval } = props;
  const overlays: Map<string, IOverlay[]> = new Map();
  const consumed: Set<IHumanAction.Part> = new Set();
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type !== "fingerOverlay") continue;
    consumed.add(part);
    const { performer, action } = row;
    const { side, weight, joints: stated, ...envelope } = part.props;
    const shown = prepareEnvelope("motion.hand", row, envelope, interval);
    if (!shown.success) return shown;
    if (!shown.value) continue;
    const { start, end } = shown.value;
    const rig = rigs.get(performer);
    const joints: Map<Bone, readonly [number, number, number]> = new Map();
    for (const [joint, angles] of Object.entries(stated) as [Joint, readonly [number, number, number]][]) {
      const bone: Bone = `${side}${joint}`;
      const item = rig?.skeleton?.bones.find((other) => other.bone === bone);
      if (!item)
        return motionFailure("motion.hand", "reference", bone, "a finger joint of the performer",
          `The hand of ${performer} has no "${bone}".`, [action, side, joint]);
      const limits = item.constraint ?? Rom[bone];
      for (const [k, axis] of AXES.entries()) {
        const range = limits?.[axis];
        const angle: number = angles[k]!;
        if (limits && !(range ? angle >= range.min && angle <= range.max : angle === 0))
          return motionFailure("motion.hand", "range", angle, "a joint angle within its clinical range",
            `The shape of ${action} turns "${bone}" of ${performer} by ${angle} degrees of ${axis}.`, [action, side, joint, axis]);
      }
      joints.set(bone, angles);
    }
    const hold: Reader.IContact | undefined = contacts.find((contact) => contact.performer === performer &&
      contact.part === `${side}Hand` && contact.start < end && start < contact.end);
    if (hold)
      return motionFailure("motion.hand", "conflict", hold.action, "a hand that holds, grips and presses nothing",
        `The ${side} hand of ${performer} has a ${hold.kind} of ${hold.action} while ${action} shapes its fingers.`,
        [action, side]);
    const others: IOverlay[] = overlays.get(performer) ?? [];
    const shared: Bone | undefined = [...joints.keys()].find((bone) => others.some((other) =>
      other.joints.has(bone) && other.start < end && start < other.end));
    if (shared)
      return motionFailure("motion.hand", "conflict", shared, "one shape per finger joint at a time",
        `Two shapes turn "${shared}" of ${performer} over the same seconds.`, [action, side]);
    others.push({ ...shown.value, weight, joints });
    overlays.set(performer, others);
  }

  function apply(instant: Reader.IInstant, subject: Reader.ISubject): ReturnType<ApplyGoals> {
    const second: number = instant.filmSecond;
    const pose: IAutoMoviePose | undefined = subject.motion?.pose;
    const rig = rigs.get(subject.id);
    const laid: Map<Bone, IAutoMovieJointPose> = new Map();
    for (const { at, weight, joints } of overlays.get(subject.id) ?? []) {
      const share: number = weight * at(second);
      if (share > 0) for (const [bone, angles] of joints) {
        const beneath: IAutoMovieJointPose | undefined = pose?.joints.find((joint) => joint.bone === bone);
        const [flexion, abduction, twist] = AXES.map((axis, k) => {
          const from: number = beneath?.[axis] ?? Rest[bone]?.[axis]?.neutral ?? 0;
          return from + share * (angles[k]! - from);
        });
        laid.set(bone, { bone, flexion: flexion!, abduction: abduction!, twist: twist! });
      }
    }
    if (!laid.size || !rig?.skeleton || !rig.resolve) return { success: true, value: subject };
    const shaped: IAutoMoviePose = {
      ...(pose ?? { skeleton: rig.skeleton.id, root: null }),
      joints: [...(pose?.joints ?? []).filter(({ bone }) => !laid.has(bone)), ...laid.values()],
    };
    return { success: true, value: { ...subject, bones: rig.resolve(shaped),
      motion: { pose: shaped, expression: subject.motion?.expression ?? null } } };
  }
  return { success: true, value: { performers: [...overlays.keys()], consumed, apply } };
}

export namespace prepareFingerOverlay {
  export interface IProps {
    readonly actions: readonly Pick<IHumanAction, "row" | "parts">[];
    readonly contacts: readonly Reader.IContact[];
    readonly rigs: Rigs;
    readonly interval: IAutoMovieMotionInterval;
  }
  export interface IOutput {
    /** Everyone on whom `apply` lays a shape. */
    readonly performers: readonly string[];

    /** The parts that it plays. */
    readonly consumed: ReadonlySet<IHumanAction.Part>;
    readonly apply: ApplyGoals;
  }
}
