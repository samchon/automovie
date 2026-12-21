import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding, IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieResult, IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareStanceTrack } from "../human-stance/prepareStanceTrack";
import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportPosture } from "../human-support/supportPosture";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { prepareFloorTransfer } from "./prepareFloorTransfer";

const up = { x: 0, y: 1, z: 0 };

export function prepareFloorRise(
  input: ISupportInput, props: Support<string>["props"], standing: Frame,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, times, rig, joints, root } = input;
  const { stances, keys } = props;
  const fail = (reason: string) => motionFailure("motion.getUp", "base", row.action,
    "a measured rise from ground through authored stances", reason, ["props", "stances"]);
  const first = stances?.[0], key = keys?.[1];
  const start = first && times.get(first.time);
  if (!first || !key || !keys || !stances || !rig.resolve || !rig.skeleton ||
      keys[0]?.posture !== "entered" || first.time !== key.time || start === undefined ||
      !(row.interval.start < start && start < input.end))
    return fail("The transfer must precede a distinct first stance.");
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  const hips = rigSite(rig, bones, "hips");
  if (!hips) return fail("Missing pelvis.");
  const sites = new Map(rig.sites);
  if (first.contacts.some(({ effector }) => effector.type === "pelvis")) {
    // The seat rolls back as the hips fold. Place the bearing at the
    // supporting feature of the actual pelvis, in the flexion left
    // between the authored sit and the common anatomical hip limit.
    const seat = sites.get("seat");
    const shapes = (rig.geometry ?? rig.segments)?.segments.find((s) => s.bone === "hips")?.shapes;
    const posture = supportPosture(key, new Map(), rig.parents, rig);
    if (!seat || seat.bone !== "hips" || !shapes?.length || !posture)
      return fail("A seated transfer requires the measured pelvic surface.");
    const flexion = Math.min(...(["leftUpperLeg", "rightUpperLeg"] as const).map((bone) => {
      const hip = rig.skeleton!.bones.find((b) => b.bone === bone);
      const limit = (hip?.constraint ?? Rom[bone])?.flexion?.max;
      return (limit ?? NaN) - (posture.joints[bone]?.[0] ?? 0);
    }));
    if (!(flexion >= 0 && flexion < 90)) return fail("The hips cannot reach the seated fold.");
    const rotation = Q.multiply(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(flexion), seat.frame.rotation);
    const normal = Q.rotateVector(rotation, up);
    let max = -Infinity;
    let position: Vector | undefined;
    for (const shape of shapes) {
      const { points, radius } = Physics.modelSolidCore(shape);
      for (const p of points) {
        const distance = V.dot(normal, p) + radius;
        if (distance > max) {
          max = distance;
          position = V.addScaled(p, normal, radius);
        }
      }
    }
    if (!position) return fail("No pelvic bearing.");
    sites.set("seat", { ...seat, frame: { position, rotation } });
  }
  const world = Rigid.preparePoint(standing);
  const feet = new Map<string, Vector>();
  for (const side of ["left", "right"]) {
    const sole = rigSite(rig, bones, side === "left" ? "soleLeft" : "soleRight");
    if (!sole) return fail("Missing standing sole.");
    feet.set(side, world(sole.position));
  }
  const track = prepareStanceTrack({
    ...input, rig: { ...rig, sites }, bones, root: standing, entry: [],
    row: { ...row, interval: { start, end: input.end } },
  }, { ...props, keys: keys.slice(1), stances: stances.map((stance) => ({
    ...stance, contacts: stance.contacts.map((contact) => {
      const { effector } = contact;
      if (contact.target || effector.type !== "foot" || (effector.point && effector.point !== "sole")) return contact;
      return { ...contact, target: { kind: "point" as const, frame: "world" as const,
        at: feet.get(effector.side)!, normal: up } };
    }),
  })) }, [], true);
  if (!track.success) return track;
  const rise = prepareFloorTransfer(row.interval.start, start, { root, joints, velocity: null,
    angularVelocity: { x: 0, y: 0, z: 0 }, limbs: {} }, track.value.at(start, false), hips.position);
  return { success: true, value: { ...track.value,
    at: (second, left) => second < start ? rise(second) : track.value.at(second, left) } };
}
