import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IHold } from "../human-custody/IHold";
import { heldFrame } from "../human-custody/heldFrame";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { cradlePose } from "./cradlePose";

export function prepareCradle(
  context: ICustodyAction,
  hold: IHold,
  part: Extract<IHumanAction.Part, { type: "custodyCradle" }>,
  rig: IRig,
  contacts: Reader.IContact[],
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, times, rigs, props } = context;
  const { performer, action, entry: start, interval: { end } } = row;
  const { crook, prop, time, sway } = part.props;
  const held: number | undefined = times.get(time);
  const previous = hold.paths.at(-1);
  const grip = hold.grips[0];
  if (!grip || hold.performer !== performer || hold.prop !== prop || grip.side !== crook ||
      grip.start > start || grip.end < end || hold.grips.length !== 1)
    return motionFailure("motion.custody", "participant", prop, "one carrying grip through the action",
      "The crook must belong to the hand already holding the prop.", ["prop"]);
  if (held === start) return motionFailure("motion.custody", "parameter", time, "a positive approach",
    "The two arms cannot enter a cradle instantaneously.", ["time"]);
  if (held === undefined || !(row.interval.start <= start && start < held && held <= end) ||
      (previous && previous.stop > start))
    return motionFailure("motion.custody", "timing", time, "a placed cradle after the preceding move",
      "The cradle overlaps another move or leaves its action clock.", ["time"]);
  if (sway && !(sway.amplitude > 0 && sway.amplitude <= Number.MAX_VALUE &&
      sway.period > 0 && sway.period <= Number.MAX_VALUE && held + sway.period / 4 > held))
    return motionFailure("motion.custody", "parameter", prop, "positive sway metres and a resolvable period",
      "The rocking motion cannot be placed on this clock.", ["sway"]);
  const nape: Frame | undefined = props.sites.get(prop)?.get("nape");
  if (!nape) return motionFailure("motion.custody", "affordance", prop, "an oriented nape surface",
    "The supporting palm has no nape to bear.", ["prop"]);
  const other: Side = crook === "left" ? "right" : "left";
  const carrying = rig.sites.get(crook === "left" ? "gripLeft" : "gripRight");
  const bearing = rig.sites.get(other === "left" ? "palmLeft" : "palmRight");
  const instant: Reader.IInstant = { filmSecond: start, side: "left" };
  const owner: Reader.ISubject | undefined = context.base(performer, instant);
  const entry: Frame | null | undefined = owner && heldFrame(hold, owner, start, rigs);
  const bones = owner?.bones;
  const shoulder = bones?.[Index[`${crook}UpperArm`]]?.worldPosition;
  const elbow = bones?.[Index[`${crook}LowerArm`]]?.worldPosition;
  const hand = bones?.[Index[`${crook}Hand`]]?.worldPosition;
  const support = bones?.[Index[`${other}Hand`]];
  const opposite = bones?.[Index[`${other}UpperArm`]]?.worldPosition;
  const joint = bones?.[Index[`${other}LowerArm`]]?.worldPosition;
  if (!owner || !entry || !shoulder || !elbow || !hand || !support || !opposite || !joint ||
      !carrying || !bearing || carrying.bone !== crook + "Hand" || bearing.bone !== other + "Hand")
    return motionFailure("motion.custody", "reference", performer, "a posed arm, grip and opposite palm",
      "The two measured contact frames and entering arm are required.", ["crook"]);

  const wrist: Frame = Rigid.prepareParent(carrying.frame)(grip.local);
  const pose = cradlePose(crook, shoulder, elbow, hand, wrist, nape);
  if (!pose) return motionFailure("motion.custody", "reach", prop, "a nape over a forward elbow",
    "The held offset and measured arm do not admit the level cradle.", ["prop"]);
  if (sway && sway.amplitude > pose.radius) return motionFailure("motion.custody", "reach",
    sway.amplitude, "a lateral excursion within the elbow radius",
    "The sway exceeds the supporting arm's horizontal arc.", ["sway", "amplitude"]);

  // Interpolate wrist centres, not offset handles. Reconstruct the prop
  // from its fixed attachment so even a rotating approach keeps the grip.
  const local = Rigid.prepareRelative(owner.root);
  const opened: Frame = local(entry);
  const from: Frame = Rigid.prepareCompose(opened)(wrist);
  const toPalm: Frame = Rigid.prepareCompose(pose.bundle)(pose.palm);
  const toHand: Frame = Rigid.prepareParent(bearing.frame)(toPalm);
  const upper: number = V.distance(opposite, joint);
  const lower: number = V.distance(joint, support.worldPosition);
  const distance: number = V.distance(opposite, toHand.position);
  if (!(upper > 0 && lower > 0 && Math.abs(upper - lower) <= distance && distance <= upper + lower))
    return motionFailure("motion.custody", "reach", distance, "a nape within the opposite arm's reach",
      "The supporting wrist cannot reach the nape at the held instant.", ["prop"]);
  const transfer = prepareRigidPath([{ time: start, pose: from }, { time: held, pose: pose.hand }]);
  const reach = prepareRigidPath([
    { time: start, pose: { position: support.worldPosition, rotation: support.worldRotation } },
    { time: held, pose: toHand },
  ]);
  if (!transfer || !reach) return motionFailure("motion.custody", "timing", time, "a positive transfer",
    "The approach has no representable duration.", ["time"]);
  const parent = Rigid.prepareParent(wrist);
  const { share } = Sampling.prepareMinimumJerk();
  const entered = previous?.bend?.(instant, owner);
  const pole: Point = entered ? local({ ...entry, position: entered }).position : elbow;
  const toward = V.prepareLerp(pole, pose.middle);
  const straight: boolean = V.length(V.cross(V.subtract(from.position, shoulder), V.subtract(pole, shoulder))) === 0;
  // A straight entry has no bend plane. Open the supporting arm below its
  // shoulder, preserving the entered plane when the arm is already bent.
  const freePole: Point = V.length(V.cross(V.subtract(support.worldPosition, opposite),
    V.subtract(joint, opposite))) === 0 ? { ...opposite, y: opposite.y - upper } : joint;

  // Drake a09e1934 systems/primitives/sine.cc:122,149-156 and
  // test/sine_test.cc:35-54. The authored amplitude is a transverse
  // displacement in metres. Invert the circular projection about the
  // shoulder and freeze the actual phase at the cut, including partial cycles.
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const extent: number = sway ? sway.amplitude / pose.radius : 0;
  const rock = sway && ((second: number): Frame => {
    const elapsed: number = Math.min(second, end) - held;
    const phase: number = (elapsed % sway.period) / sway.period;
    const rotation = yaw(Math.asin(extent * Math.sin(2 * Math.PI * phase)) * Rotation.RAD2DEG);
    return { rotation, position: V.subtract(shoulder, Q.rotateVector(rotation, shoulder)) };
  });
  hold.paths.push({
    action, start, stop: end,
    at(second, subject) {
      const target: Frame = second <= start ? opened : second < held ? parent(transfer(second))
        : rock ? Rigid.prepareCompose(rock(second))(pose.bundle) : pose.bundle;
      return Rigid.prepareCompose(subject.root)(target);
    },
    bend({ filmSecond }, subject) {
      const point: Point = filmSecond < held
        ? straight ? pose.middle : toward(share((filmSecond - start) / (held - start)))
        : rock ? Rigid.preparePoint(rock(filmSecond))(pose.middle) : pose.middle;
      return Rigid.preparePoint(subject.root)(point);
    },
  });
  hold.requiredUntil = Math.max(hold.requiredUntil, end);
  context.arms.push({
    performer, action, side: other, site: "palm", start, end,
    bend: (_, subject) => Rigid.preparePoint(subject.root)(freePole),
    at({ filmSecond }, subject) {
      const target: Frame = filmSecond < held ? Rigid.prepareCompose(reach(filmSecond))(bearing.frame)
        : rock ? Rigid.prepareCompose(rock(filmSecond))(toPalm) : toPalm;
      return Rigid.prepareCompose(subject.root)(target);
    },
  });
  if (held < end) contacts.push({
    performer, action, start: held, end, counterpart: prop,
    part: `${other}Hand`, kind: "bear",
    support: { kind: "prop", subject: prop, point: "nape", carries: false },
  });
  return { success: true, value: null };
}
