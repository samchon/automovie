import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieResult,
} from "@automovie/interface";

import { soleHeading } from "../human-gait/soleHeading";
import { motionFailure } from "../motion/motionFailure";
import type { IPostureKey } from "./IPostureKey";
import type { IStanceScript } from "./IStanceScript";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportWindows } from "./ISupportWindows";
import { fitAngle } from "./fitAngle";
import { holdOneself } from "./holdOneself";
import { levelEntry } from "./levelEntry";
import { supportPosture } from "./supportPosture";
import { supportWindows } from "./supportWindows";

/** Read a declared support as the script of a stance. */
export function scriptSupport(
  input: ISupportInput, props: Support<string>["props"], driven: ReadonlySet<AutoMovieHumanLimb>,
): IAutoMovieResult<IStanceScript, IAutoMovieCompilerFinding, null> {
  const { rig, joints, times, end, row: { interval: { start } } } = input;
  const { selfContacts, ...external } = props;
  const planned: ReturnType<typeof supportWindows> = supportWindows(input, external);
  if (!planned.success) return planned;
  const windows: ISupportWindows = planned.value;
  const self: ReturnType<typeof holdOneself> = holdOneself(input, selfContacts ?? []);
  if (!self.success) return self;

  const entry: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(joints.map((joint) => [joint.bone, joint]));
  const { frame, pitch, roll }: ReturnType<typeof levelEntry> = levelEntry(input);
  const keys: IPostureKey[] = [];
  function fail(time: string, reason: string, kind: string = "service"): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.support", kind, time, "a supported posture on the action's clock", reason, ["props", "keys"]);
  }
  for (const declared of props.keys ?? []) {
    const { angles, centre, facing, ...bare } = declared;
    const { time, stop, balance, mirrored, posture } = bare;
    const second: number | undefined = times.get(time);
    if (second === undefined || second < start || second > end || second <= (keys.at(-1)?.second ?? -Infinity))
      return fail(time, "The posture is missing on the clock or out of order.", "timing");
    const flying: boolean = windows.flights.some((flight): boolean => flight.start <= second && second <= flight.end);
    if (flying && stop) return fail(time, "A body cannot stop in the air.", "timing");
    if (centre && "novice" in centre.behind) return fail(time, "The distance of the centre is not resolved for this performer.");
    const shape: ReturnType<typeof supportPosture> = supportPosture(bare, entry, rig.parents, rig, !flying);
    if (!shape) return fail(time, "The posture names a joint or a measure that this body lacks.");
    const key: IPostureKey = { second, yaw: shape.yaw, pitch: shape.pitch, roll: shape.roll, joints: { ...shape.joints },
      stop: stop ?? (!flying && windows.boundaries.includes(second)),
      ...(shape.root.y !== 0 && { lift: shape.root.y }), ...(balance && { free: balance === "free" }) };
    if (posture === "entered") Object.assign(key, { pitch, roll: mirrored && roll !== 0 ? -roll : roll });
    if (facing) {
      const faced: ReturnType<ISupportInput["station"]> = input.station(facing);
      if (!faced) return fail(time, "The faced frame is not measured.", "reference");
      key.yaw = Math3.shortestDegrees(soleHeading(faced.frame) - soleHeading(frame));
    }
    const posed: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(entry);
    for (const [bone, [flexion, abduction, twist]] of Object.entries(key.joints) as [AutoMovieHumanoidBone, [number, number, number]][])
      posed.set(bone, { bone, flexion, abduction, twist });
    for (const angle of angles ?? []) {
      const { degrees } = angle;
      const [least, most]: readonly [number, number] = degrees.type === "exact" ? [degrees.value, degrees.value] : [degrees.minimum, degrees.maximum];
      if (least <= 0 || least > most || most >= 180)
        return fail(time, "An angle between two arms lies between 0 and 180 degrees.", "range");
      const bent: IAutoMovieJointPose | undefined = fitAngle(rig, posed, angle);
      if (!bent) return fail(time, "The angle's landmarks lie on no joint of this body.", "reference");
      posed.set(bent.bone, bent);
      key.joints[bent.bone] = [bent.flexion ?? 0, bent.abduction ?? 0, bent.twist ?? 0];
    }
    keys.push(key);
  }
  return { success: true, value: { windows, keys, self: self.value, driven, free: props.balance === "free",
    minimumJerk: "minimumJerk" in props && props.minimumJerk === true } };
}
