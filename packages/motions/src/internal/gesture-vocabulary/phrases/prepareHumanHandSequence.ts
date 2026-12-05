import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../../posture/AutoMovieMotionHumanPosture";
import { HUMAN_DIGIT_NAMES } from "../../hand-kinematics/HUMAN_DIGIT_NAMES";
import { prepareFitHumanDigits } from "../../body-kinematics/prepareFitHumanDigits";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { readHumanDigitBones } from "../../hand-kinematics/readHumanDigitBones";
import { AutoMovieMotionHumanDefaults } from "../../../authoring/AutoMovieMotionHumanDefaults";
import { certifyHumanHandSequence } from "../../pose-clearance/certifyHumanHandSequence";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";

/** Fit digit goals at their own key postures (Handrix §5.2.1) and publish joint curves. */
export function prepareHumanHandSequence<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.ISequence<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const { phases, side } = props;
  const start: number = props.start === undefined
    ? 0
    : phases.time(props.start);
  const back: number | undefined =
    props.back === undefined ? undefined : phases.time(props.back);
  if (props.keys.length === 0)
    throw refusal("keys", 0, "a sequence needs at least one key", "add a key");
  if (props.prop !== undefined && entry.holds[side] !== props.prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: `the ${side} hand does not enter holding ${props.prop}`,
      fix: "take the prop first or use the hand holding it",
    });

  const digits: IDigit[] = HUMAN_DIGIT_NAMES.map((name): IDigit => ({
    name: name.toLowerCase() as Digit,
    goal: `${side}${name}`,
    bones: readHumanDigitBones(side, name),
  })).filter((digit: IDigit): boolean =>
    digit.bones.every((bone: AutoMovieHumanoidBone): boolean =>
      body.topology.reachableBones.includes(bone),
    ),
  );
  const beneath: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
    context,
  );
  const keys: readonly IKey[] = admitKeys(
    context,
    props,
    digits,
    beneath,
    start,
    back,
  );
  const events: IAutoMovieMotionEvent[] = keys.flatMap(
    (key: IKey): IAutoMovieMotionEvent[] =>
      key.event === undefined ? [] : [{ name: key.event, time: key.time }],
  );
  if (keys.every((key: IKey): boolean => key.digits.length === 0))
    return prepareHumanPart({ events });
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body, entry.pose);
  const fit: ReturnType<typeof prepareFitHumanDigits> | undefined = keys.some(
    (key: IKey): boolean =>
      key.digits.some(
        (digit: ISequenceDigit): boolean => digit.authored.type === "contact",
      ),
  )
    ? prepareFitHumanDigits(body)
    : undefined;
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const touch: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key: "contact.touch" });
  const tolerance: number = touch.value as number;
  const entered: Angles = anglesOf(entry.pose.joints);
  const staged: IStagedKey[] = [{ time: start, stop: true, angles: entered }];
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
  let holding: IBoundContact[] = [];
  for (const [index, key] of keys.entries()) {
    const previous: Angles = staged.at(-1)!.angles;
    const angles: Angles = previous.slice();
    const goals: Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>> = {};
    const bound: IBoundContact[] = [];
    key.digits.forEach(({ digit, authored, axis, at }: ISequenceDigit): void => {
      if (authored.type === "pose") {
        digit.bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
          const value: IAutoMovieVector3 = {
            x: authored.flexion[i]!,
            y: i === 0 ? (authored.spread ?? 0) : 0,
            z: 0,
          };
          const limited: IAutoMovieVector3 = vector(
            body.projection.values(bone, value.x, value.y, value.z),
          );
          if (!sameAngles(value, limited))
            throw refusal(axis, value, `${bone} exceeds its joint range`, "give angles in the digit's clinical range");
          angles[AutoMovieEngineBoneIndex[bone]] = value;
        });
        return;
      }
      const frame: IAutoMovieRigidTransform = at!(key.time);
      const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP);
      goals[digit.goal] = {
        point: frame.position,
        normal: outward,
        surface: authored.digit.endsWith("Tip") ? "tip" : "pad",
        contact: true,
      };
      // A new fit starts from this key's own entry, not a previous fit.
      for (const bone of digit.bones) {
        const slot: number = AutoMovieEngineBoneIndex[bone];
        angles[slot] = entered[slot];
      }
      bound.push({ axis, digit, authored, frame, outward });
    });
    if (bound.length > 0) {
      context.work?.({
        kind: "fit",
        operation: "fitHumanDigits",
        command: "AutoMovieMotionHumanHand.sequence",
      });
      const pose: IAutoMoviePose = display(beneath(key.time));
      const fitted: IAutoMoviePose = fit!(
        writeAngles(pose, digits, angles),
        goals,
      );
      const result: Angles = anglesOf(fitted.joints);
      const bones = bonesOf(fitted);
      for (const contact of bound) {
        const actual: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareFrame(
          body, side, contact.authored.digit,
        )(bones);
        const miss: number = AutoMovieEngineVector3.distance(
          actual.point,
          contact.frame.position,
        );
        const facing: number = -AutoMovieEngineVector3.dot(
          actual.normal,
          contact.outward,
        );
        if (miss > tolerance || facing < MIN_FACING)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: contact.axis,
            value: miss,
            feasible: { kind: "range", minimum: 0, maximum: tolerance, unit: "m" },
            reason: `the digit misses its contact point by ${miss} m or cannot oppose its normal at ${key.time} s`,
            fix: "bring the contact inside the digit's reach and face it toward the digit",
          });
        for (const bone of contact.digit.bones) {
          const slot: number = AutoMovieEngineBoneIndex[bone];
          angles[slot] = result[slot];
        }
      }
    }
    keepHeldAngles(holding, previous, angles);
    if (key.time === start) staged.pop();
    staged.push({ time: key.time, stop: key.stop, angles });
    holding = bound.filter((contact: IBoundContact): boolean => contact.authored.hold !== false);
    for (const contact of holding) {
      const end: number = keys[index + 1]?.time ?? back ?? phases.end;
      if (end > key.time)
        contacts.push(contactWindow(context, side, contact, key.time, end, phases.end));
    }
  }
  if (back !== undefined) {
    keepHeldAngles(holding, staged.at(-1)!.angles, entered);
    staged.push({ time: back, stop: true, angles: entered });
  }

  const tracks: IAutoMovieMotionHumanPreparedJoint[] = digits.flatMap(
    (digit: IDigit): IAutoMovieMotionHumanPreparedJoint[] =>
      digit.bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
          const slot: number = AutoMovieEngineBoneIndex[bone];
          return prepareHumanJointTrack({
            bone,
            start,
            end: phases.end,
            blend: "replace",
            angles: staged.map(
              (key: IStagedKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                type: key.stop ? "stop" : "pass",
                time: key.time,
                value: key.angles[slot] ?? ZERO,
              }),
            ),
          });
        },
      ),
  );
  if (tracks.length !== 0)
    certifyHumanHandSequence(
      context,
      digits.map((digit: IDigit): readonly AutoMovieHumanoidBone[] => digit.bones),
      tracks,
      staged.map((key: IStagedKey): IAutoMoviePose => writeAngles(entry.pose, digits, key.angles)),
      start,
      staged.at(-1)!.time,
      tolerance,
    );
  return prepareHumanPart({ tracks, events, contacts, defaults: [touch.use] });
}

/** Bind key times and target readers and refuse ambiguous input before fitting. */
function admitKeys<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.ISequence<Instant>,
  digits: readonly IDigit[],
  beneath: ReturnType<typeof prepareHumanBeneath>,
  start: number,
  back: number | undefined,
): IKey[] {
  const keys: IKey[] = [];
  for (const [index, key] of props.keys.entries()) {
    const time: number = props.phases.time(key.time);
    if (time < start || time > props.phases.end || time <= (keys.at(-1)?.time ?? -Infinity))
      throw refusal(`keys[${index}].time`, key.time, "digit keys must increase within the sequence", "order the keys after start and within the phases");
    const given: ISequenceDigit[] = [];
    for (const [slot, authored] of key.digits.entries()) {
      const axis: string = `keys[${index}].digits[${slot}]`;
      const name: string = authored.type === "pose"
        ? authored.digit
        : authored.digit.slice(0, -3);
      const digit: IDigit | undefined = digits.find(
        (item: IDigit): boolean => item.name === name,
      );
      if (digit === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant", axis, value: authored.digit,
          reason: `the ${props.side} hand lacks the complete ${name} chain`,
          fix: "name a digit the body has",
        });
      if (given.some((item: ISequenceDigit): boolean => item.digit === digit))
        throw refusal(axis, name, "the key states the same digit twice", "state each digit once at the key");
      if (authored.type === "contact" && authored.freedom !== undefined && authored.freedom.type !== "fixed")
        throw refusal(`${axis}.freedom`, authored.freedom.type, "digit fitting requires a fixed point and normal", "name a fixed contact");
      given.push({
        digit, authored, axis,
        ...(authored.type === "contact"
          ? { at: prepareHumanFrame(context, authored.target)(beneath).at }
          : {}),
      });
    }
    keys.push({
      time,
      stop: key.stop ?? false,
      digits: given,
      ...(key.event === undefined ? {} : { event: key.event }),
    });
  }
  if (back !== undefined && (back <= keys.at(-1)!.time || back > props.phases.end))
    throw refusal("back", back, "the return must follow the last key within the phases", "move back after the last key");
  return keys;
}

/** A hold cannot end at another pose without an intervening release interval. */
function keepHeldAngles(contacts: readonly IBoundContact[], before: Angles, after: Angles): void {
  for (const contact of contacts)
    if (contact.digit.bones.some((bone: AutoMovieHumanoidBone): boolean => {
      const slot: number = AutoMovieEngineBoneIndex[bone];
      return !sameAngles(before[slot] ?? ZERO, after[slot] ?? ZERO);
    }))
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: contact.axis, value: contact.authored.digit,
        reason: "the next key moves the digit before this contact can release",
        fix: "set hold false or give the digit a key where it can release before moving",
      });
}

/** Record only holds whose relative wrist and target can be kept by a joint curve. */
function contactWindow(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  contact: IBoundContact,
  start: number,
  end: number,
  duration: number,
): IAutoMovieMotionHumanPreparedContact {
  let target: IAutoMovieMotionFrameTarget = contact.authored.target;
  const frames: IAutoMovieMotionFrameTarget[] = [];
  while (target.type === "offset") {
    frames.push(target);
    target = target.of;
  }
  const held: boolean = target.type === "held" &&
    target.prop === context.entry.holds[side] &&
    frames.every((frame: IAutoMovieMotionFrameTarget): boolean => frame.type === "offset" && frame.axes !== "world");
  const still: boolean = context.carrier === undefined && (context.beneath?.length ?? 0) === 0;
  let support: IAutoMovieMotionHumanContactWindow.ISupport;
  let local: IAutoMovieRigidTransform;
  if (held && target.type === "held") {
    support = { kind: "prop", subject: target.prop, carries: false };
    local = AutoMovieEngineRigidTransform.prepareRelative(
      prepareHumanFrame(context, target)(prepareHumanBeneath(context)).at(start),
    )(contact.frame);
  } else if (still && (target.type === "world" || target.type === "surface")) {
    support = { kind: "ground", height: contact.frame.position.y };
    local = { position: { ...contact.frame.position, y: 0 }, rotation: contact.frame.rotation };
  } else if (still && (target.type === "site" || target.type === "root") && target.entity !== undefined &&
    context.prop(target.entity).restsThrough?.(context.offset + end) === true) {
    support = {
      kind: "prop", subject: target.entity, carries: false,
      ...(target.type === "site" ? { point: target.site } : {}),
    };
    local = frames.length === 0
      ? { position: ZERO, rotation: AutoMovieEngineQuaternion.identity() }
      : AutoMovieEngineRigidTransform.prepareRelative(
          prepareHumanFrame(context, target)().at(start),
        )(contact.frame);
  } else
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: contact.axis, value: contact.authored.target,
      reason: "the contact frame is not proven stationary relative to this wrist over its hold",
      fix: "use a stationary wrist and target, a frame on the held prop, or a touch without a hold",
    });
  const name: string = contact.authored.digit;
  const region: AutoMovieHumanoidRegion = `${name}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion;
  return {
    part: `${side}Hand`,
    kind: "bear",
    load: 0,
    region,
    support,
    start: start / duration,
    end: end / duration,
    material: {
      bone: context.body.surfaces.regions[region].bone,
      point: local.position,
      normal: AutoMovieEngineQuaternion.rotateVector(local.rotation, UP),
      clearance: 0,
    },
  };
}

function anglesOf(joints: readonly IAutoMovieJointPose[]): Angles {
  const angles: Angles = [];
  for (const joint of joints) angles[AutoMovieEngineBoneIndex[joint.bone]] = vector(joint);
  return angles;
}

function vector(joint: IAutoMovieJointPose): IAutoMovieVector3 {
  return {
    x: joint.flexion ?? 0,
    y: joint.abduction ?? 0,
    z: joint.twist ?? 0,
  };
}

function writeAngles(
  pose: IAutoMoviePose,
  digits: readonly IDigit[],
  angles: Angles,
): IAutoMoviePose {
  const authored: (IAutoMovieJointPose | undefined)[] = [];
  for (const digit of digits)
    for (const bone of digit.bones) {
      const slot: number = AutoMovieEngineBoneIndex[bone];
      const at: IAutoMovieVector3 = angles[slot] ?? ZERO;
      authored[slot] = { bone, flexion: at.x, abduction: at.y, twist: at.z };
    }
  return {
    ...pose,
    joints: [
      ...pose.joints.filter(
        (joint: IAutoMovieJointPose): boolean =>
          authored[AutoMovieEngineBoneIndex[joint.bone]] === undefined,
      ),
      ...authored.filter(
        (joint: IAutoMovieJointPose | undefined): joint is IAutoMovieJointPose =>
          joint !== undefined,
      ),
    ],
  };
}

function sameAngles(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) <= 1e-9;
}

function refusal(axis: string, value: unknown, reason: string, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}

type Digit = IAutoMovieMotionHumanHeldWork.Digit;
type Angles = (IAutoMovieVector3 | undefined)[];

interface IDigit {
  name: Digit;
  goal: AutoMovieHumanDigit;
  bones: readonly AutoMovieHumanoidBone[];
}

interface IKey {
  time: number;
  stop: boolean;
  digits: readonly ISequenceDigit[];
  event?: string;
}

interface ISequenceDigit {
  digit: IDigit;
  authored: IAutoMovieMotionHumanHand.ISequenceDigit;
  axis: string;
  at?: (t: number) => IAutoMovieRigidTransform;
}

interface IStagedKey {
  time: number;
  stop: boolean;
  angles: Angles;
}

interface IBoundContact {
  axis: string;
  digit: IDigit;
  authored: Extract<IAutoMovieMotionHumanHand.ISequenceDigit, { type: "contact" }>;
  frame: IAutoMovieRigidTransform;
  outward: IAutoMovieVector3;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const MIN_FACING: number = Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
