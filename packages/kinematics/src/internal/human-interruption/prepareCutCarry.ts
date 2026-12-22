import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareInertialDecay } from "../clip/prepareInertialDecay";
import { relativeRotationVector } from "../clip/relativeRotationVector";
import type { ICutCarry } from "./ICutCarry";

/**
 * Carry the motion of an interrupted action into the one that enters at the cut.
 *
 * The difference of the two at the cut, in place and in rate, is laid over the
 * entered action and decays to nothing. The body therefore keeps its place and its
 * speed through the cut. Differences of several cuts add up, because each is a
 * difference of the actions alone.
 *
 * @param props.source The interrupted action one step before the cut and at it.
 * @param props.target The entered action at the cut and one step after it.
 * @param props.step The seconds between two poses of one action, positive.
 * @param props.seconds How long the difference decays, positive.
 * @param props.carries Whether a part may leave what the entered action states for it.
 * @returns What is laid over the entered action at a number of seconds after the cut, null once it is gone.
 */
export function prepareCutCarry({ source, target, step, seconds, carries }: {
  readonly source: readonly [before: ICutCarry.IPose, cut: ICutCarry.IPose];
  readonly target: readonly [cut: ICutCarry.IPose, after: ICutCarry.IPose];
  readonly step: number;
  readonly seconds: number;
  carries(part: Bone | "root"): boolean;
}): (elapsed: number) => ICutCarry | null {
  const [earlier, from] = source;
  const [to, later] = target;
  const joints = [...to.joints].flatMap(([bone, entered]) => {
    const before = earlier.joints.get(bone), left = from.joints.get(bone), after = later.joints.get(bone);
    if (!before || !left || !after || !carries(bone)) return [];
    const axes = entered.map((angle, i) =>
      decay(left[i]! - angle, (left[i]! - before[i]! - after[i]! + angle) / step, seconds));
    return [{ bone, axes }];
  });
  const root = carries("root") ? {
    place: vector(V.subtract(from.root.position, to.root.position), V.scale(V.subtract(
      V.subtract(from.root.position, earlier.root.position), V.subtract(later.root.position, to.root.position)), 1 / step), seconds),
    turn: vector(relativeRotationVector(to.root.rotation, from.root.rotation), V.scale(V.subtract(
      relativeRotationVector(earlier.root.rotation, from.root.rotation),
      relativeRotationVector(to.root.rotation, later.root.rotation)), 1 / step), seconds),
  } : null;
  return (elapsed) => elapsed >= seconds ? null : {
    joints: new Map(joints.map(({ bone, axes }) => [bone, axes.map((axis) => axis(elapsed).value)])),
    root: root && { place: root.place(elapsed), turn: root.turn(elapsed) },
  };
}

/** The decay of one number, with its rate. */
function decay(offset: number, velocity: number, seconds: number): (elapsed: number) => { value: number; rate: number } {
  const { end, b, c } = prepareInertialDecay(offset, velocity, seconds, false);
  return (elapsed) => {
    const s: number = Math.max(0, end - elapsed);
    return { value: s * s * s * s * (b + c * s), rate: -s * s * s * (4 * b + 5 * c * s) };
  };
}

function vector(offset: Vector, velocity: Vector, seconds: number): (elapsed: number) => ICutCarry.IVector {
  const x = decay(offset.x, velocity.x, seconds);
  const y = decay(offset.y, velocity.y, seconds);
  const z = decay(offset.z, velocity.z, seconds);
  return (elapsed) => {
    const a = x(elapsed), b = y(elapsed), c = z(elapsed);
    return { value: V.create(a.value, b.value, c.value), rate: V.create(a.rate, b.rate, c.rate) };
  };
}
