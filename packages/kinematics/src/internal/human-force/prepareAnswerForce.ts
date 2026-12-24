import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalBalance as Balance } from "@automovie/physics";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportSwing } from "../human-support/supportSwing";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";

export function prepareAnswerForce(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "answerForce" }>,
  rig: IRig, placement: Frame, entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, force } = action;
  if (!force || !rig.resolve || !rig.skeleton || row.entryBase !== "standing" ||
      entered.some(({ bone }) => /Leg|Foot/.test(bone)))
    return motionFailure("motion.answerForce", "base", part.props.start, "a measured standing entry",
      "The capture response requires two planted feet.");
  const { span, center, push, refusal } = force;
  const sample = Balance.bind(span);
  const zero = { x: 0, y: 0, z: 0 };
  const toWorld = Rigid.prepareCompose(placement);
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...entered],
  });
  const inverse = Q.inverse(placement.rotation);
  const contacts: Reader.IContact[] = [];
  const support = { kind: "ground" as const, height: placement.position.y };
  const legs = (["left", "right"] as const).map((side) => {
    const foot = side === "left" ? "leftFoot" : "rightFoot";
    const ankle = toWorld(rigSite(rig, bones, foot)!);
    const hip = toWorld(rigSite(rig, bones, side + "UpperLeg")!).position;
    const knee = toWorld(rigSite(rig, bones, side + "LowerLeg")!).position;
    const reach = V.distance(hip, knee) + V.distance(knee, ankle.position);
    // Perry and Burnfield gait lift on Winter segment lengths, as in
    // 2765abcd3784 motions/src/internal/walk-foot-contacts/WALK_NATIVE_SWING_LIFT.ts.
    // A single push leaves and lands every recovery step at rest.
    const lift = 0.063 * (hip.y - support.height);
    const swings = refusal ? [] : span.swings.filter((step) => step.bone === foot).map((
      { start, end, from, to },
    ) => ({
      start, sample: supportSwing(
        { position: { ...from.position, y: ankle.position.y }, rotation: ankle.rotation },
        { position: { ...to, y: ankle.position.y }, rotation: ankle.rotation },
        start, end, lift, undefined, undefined, true),
    }));
    function place(time: number): Vector {
      return swings.filter((swing) => time > swing.start).at(-1)?.sample?.(time).frame.position ?? ankle.position;
    }
    let start = row.interval.start;
    function plant(until: number): void {
      const end = Math.min(row.interval.end, until);
      if (start < end) contacts.push({ performer: row.performer, action: row.action,
        part: foot, kind: "plant", support, counterpart: null, start, end });
    }
    // A stationary foot changes from sharing weight to single support and
    // back at the other foot's lift and landing.
    if (!refusal) for (const step of span.swings) {
      plant(row.entry + step.start);
      start = row.entry + step.start;
      if (step.bone !== foot) plant(row.entry + step.end);
      start = row.entry + step.end;
    }
    plant(refusal ? row.entry + push : row.interval.end);
    return { foot, ankle, hip, thigh: V.distance(hip, knee), shank: V.distance(knee, ankle.position),
      reach, swings, place, side };
  });
  if (legs.some(({ swings }) => swings.some(({ sample }) => !sample)))
    return motionFailure("motion.answerForce", "range", part.props.start, "a representable recovery step",
      "A recovery swing exceeds the representable time or distance range.");
  function at(second: number): ITravelPose {
    const time = second - row.entry;
    if (refusal || time <= push)
      return { root: placement, joints: [], limbs: {}, velocity: zero, angularVelocity: zero };
    const state = sample(time);
    const shift = span.swings.length
      ? { ...zero }
      : V.subtract(state.center, center);
    // During a step the pendulum centre is not the pelvis. Carry the
    // hips over the ankle midpoint, as in IHMC 4d2cfccb
    // MovingMidFootZUpGroundFrame.java:47-84 and its test:37-90.
    if (span.swings.length) {
      for (const { ankle, place } of legs) {
        const placed = place(time);
        shift.x += (placed.x - ankle.position.x) / 2;
        shift.z += (placed.z - ankle.position.z) / 2;
      }
    }
    const limbs: ITravelPose["limbs"] = {};
    for (const { side, ankle, hip, place, reach } of legs) {
      const point = place(time);
      const radius = Math.hypot(
        point.x - hip.x - shift.x,
        point.z - hip.z - shift.z,
      );
      const height = Math.sqrt(
        Math.max(0, (reach - radius) * (reach + radius)),
      );
      shift.y = Math.min(shift.y, point.y + height - hip.y);
      limbs[side === "left" ? "leftLeg" : "rightLeg"] = {
        point, bend: point, rotation: ankle.rotation, reach: "exact",
      };
    }
    for (const { side, hip, thigh, shank } of legs) {
      const goal = limbs[side === "left" ? "leftLeg" : "rightLeg"]!;
      const delta = Q.rotateVector(
        inverse,
        V.subtract(goal.point, V.add(hip, shift)),
      );
      // With foot twist locked the inverse ankle turn is Rx(f) Rz(-a).
      // In that frame the flexed knee leaves a horizontal component
      // thigh*sin(k) and a vertical component shank + thigh*cos(k).
      const length = V.length(delta);
      const cosine = Math.min(
        1,
        Math.max(
          -1,
          (length * length - thigh * thigh - shank * shank) / (2 * thigh * shank),
        ),
      );
      const vertical = shank + thigh * cosine;
      const roll = Math.asin(Math.min(1, Math.max(-1, delta.x / vertical)));
      const angle = Math.atan2(-delta.z, -delta.y) +
        Math.atan2(thigh * Math.sqrt(1 - cosine * cosine), vertical * Math.cos(roll));
      const normal = Q.rotateVector(placement.rotation, {
        x: Math.cos(roll),
        y: Math.sin(roll) * Math.cos(angle),
        z: Math.sin(roll) * Math.sin(angle),
      });
      goal.bend =
        V.add(goal.point, V.cross(V.subtract(goal.point, V.add(hip, shift)), normal));
    }
    return {
      root: {
        position: V.add(placement.position, shift),
        rotation: placement.rotation,
      },
      joints: [],
      limbs,
      velocity: null,
      angularVelocity: zero,
    };
  }
  return {
    success: true,
    value: {
      at,
      contacts,
      footfalls: [],
      knots: [
        row.entry + push,
        ...span.branches.map((step) => row.entry + step.time),
      ],
    },
  };
}
