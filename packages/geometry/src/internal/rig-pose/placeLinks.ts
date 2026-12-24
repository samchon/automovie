import type {
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiplyTurns } from "../rotation-vector/multiplyTurns";
import { turnOfVector } from "../rotation-vector/turnOfVector";
import { turnVector } from "../rotation-vector/turnVector";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { INumberedRig } from "./INumberedRig";

/**
 * Place a run of links after their parents, seven numbers for each: its origin and the unit
 * quaternion of its turn.
 *
 * The axes of a joint act one after the other. A ball turns by its twist and then by its swing,
 * each as a rotation vector. The parent of the first link of the run has to be placed already,
 * and so has the root when the run begins with it.
 *
 * @param values Value of each coordinate of the rig, degrees and metres.
 * @param frames What is written, seven numbers for each link of the rig.
 * @param from First link of the run.
 * @param to Last link of the run.
 * @param lifts Way that each link is moved in the frame of its parent beside its joint, three
 *   numbers for each, or `null` for none.
 * @param held Links whose place is given and not calculated.
 */
export function placeLinks(
  { rig, links }: Pick<INumberedRig, "rig" | "links">,
  values: ArrayLike<number>,
  frames: Float64Array,
  from: number,
  to: number,
  lifts: Float64Array | null = null,
  held: ReadonlyMap<string, IAutoMovieRigidTransform> | null = null,
): void {
  const attitude: Float64Array = new Float64Array(4);
  const turn: Float64Array = new Float64Array(4);
  const place: Float64Array = new Float64Array(3);
  const step: Float64Array = new Float64Array(3);
  const move = (turned: ArrayLike<number>, at: number, x: number, y: number, z: number): void => {
    turnVector(turned, at, x, y, z, step, 0);
    for (let axis: number = 0; axis < 3; ++axis) place[axis] = place[axis]! + step[axis]!;
  };
  const turnBy = ({ x, y, z }: IAutoMovieVector3, degrees: number): void => {
    const angle: number = DEG2RAD * degrees;
    turnOfVector(angle * x, angle * y, angle * z, turn, 0);
    multiplyTurns(attitude, 0, turn, 0, attitude, 0);
  };
  for (let link: number = from; link <= to; ++link) {
    const { id, parent, joint, first } = links[link]!;
    const given: IAutoMovieRigidTransform | undefined = held?.get(id);
    if (given) {
      const { position, rotation } = given;
      frames.set([position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w], 7 * link);
      continue;
    }
    if (parent < 0) continue;
    const { frame, motion }: IAutoMovieRigJoint = rig.joints![joint]!;
    const base: number = 7 * parent;
    place.set([frames[base]!, frames[base + 1]!, frames[base + 2]!]);
    move(
      frames, base + 3,
      frame.position.x + (lifts?.[3 * link] ?? 0),
      frame.position.y + (lifts?.[3 * link + 1] ?? 0),
      frame.position.z + (lifts?.[3 * link + 2] ?? 0),
    );
    turn.set([frame.rotation.x, frame.rotation.y, frame.rotation.z, frame.rotation.w]);
    multiplyTurns(frames, base + 3, turn, 0, attitude, 0);
    if (motion.type === "axes")
      motion.axes.forEach(({ motion: kind, direction }, index): void => {
        const value: number = values[first + index]!;
        if (kind === "turn") turnBy(direction, value);
        else move(attitude, 0, value * direction.x, value * direction.y, value * direction.z);
      });
    else {
      const { axis, side } = motion;
      const [x, y] = [values[first]!, values[first + 1]!];
      turnBy(
        {
          x: x * side.x + y * (axis.y * side.z - axis.z * side.y),
          y: x * side.y + y * (axis.z * side.x - axis.x * side.z),
          z: x * side.z + y * (axis.x * side.y - axis.y * side.x),
        },
        1,
      );
      turnBy(axis, values[first + 2]!);
    }
    frames.set(place, 7 * link);
    frames.set(attitude, 7 * link + 3);
  }
}
