import type {
  IAutoMovieModelJointTravel,
  IAutoMovieMotionBranch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelContext } from "../IModelContext";
import { readModelPart, type IModelPartReading } from "../readModelPart";

/**
 * A hinge's limb as a beam: the round straight bar it carries, from the hinge
 * along its `+X`, gives the length and both radii, and the hinge its material.
 *
 * The bar must start at the hinge and run along its `+X`, as a sway travel reads
 * a branch from its hinge's rest, so its measures and its place agree.
 *
 * @param frame The hinge's frame in the model.
 * @throws {Error} If it is no hinge, carries other than one round straight bar
 *   that starts at it along its `+X`, or its material is out of range.
 */
export function measureModelBeam(
  context: IModelContext,
  joint: IAutoMovieModelJointTravel,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionBranch {
  const { kind, carries, beam } = joint;
  if (kind !== "hinge") throw new Error(`a ${kind} bends no limb in the wind`);
  for (const [name, value] of Object.entries(beam!)) {
    const least: boolean = name === "leaves" ? value >= 0 : value > 0;
    if (!(least && value < Infinity))
      throw new Error(`its beam's ${name} is ${value}, out of its range`);
  }
  if (!(beam!.damping < 1))
    throw new Error(`its beam's damping is ${beam!.damping}, not under 1`);
  if (carries.length !== 1)
    throw new Error(`a limb is one bar, and it carries ${carries.length} parts`);
  const bar: IModelPartReading = readModelPart(context, carries[0]!);
  const { run, radius } = bar.member.form!;
  if (run === undefined || radius === undefined || bar.solids.length !== 1)
    throw new Error(`"${carries[0]}" is no round straight bar to bend as a limb`);
  const { position, rotation }: IAutoMovieRigidTransform = bar.member.frame!;
  const along: IAutoMovieVector3 = rotateVector(rotation, Y);
  const out: IAutoMovieVector3 = rotateVector(frame.rotation, X);
  // Either end may be the base: the one at the hinge.
  const sign: number = dot(along, out) < 0 ? -1 : 1;
  const base: IAutoMovieVector3 = addScaled(position, along, (-sign * run) / 2);
  const gap: number = length(subtract(base, frame.position));
  if (!(gap <= NEAR * run) || !(sign * dot(along, out) >= 1 - NEAR))
    throw new Error(
      `"${carries[0]}" does not start at it along its +X, ${gap} m away`,
    );
  return { length: run, radius, tip: radius, ...beam! };
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Rounding of a placed bar, relative to its length. */
const NEAR: number = 1e-9;
