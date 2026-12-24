import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";
import { spreadHumanFaceChannels } from "./spreadHumanFaceChannels";

/**
 * Read which pose a skin draws of the one that it is asked for, and tell the difference.
 *
 * Every pose is drawn. A channel that this face lacks plays on its neighbours. A value past what
 * the rig admits stops there, a value for something that the skin does not have is left out, and of
 * two values for one coordinate the last counts. A root without a rotation stands upright, and one
 * whose rotation has another length than 1 is drawn as it is. Each of these is named by a warning.
 */
export function prepareAdmitHumanSkinPose(
  rig: RigPose.INumberedRig,
): (
  pose: IAutoMovieRigPose,
) => { drawn: IAutoMovieRigPose; warnings: IAutoMovieGeometryError[] } {
  const has = (coordinate: IAutoMovieRigCoordinate): boolean =>
    RigPose.findRigNumber(rig.coordinates, coordinate) >= 0;

  return (pose) => {
    const warnings: IAutoMovieGeometryError[] = [];
    const warn = (reason: string, path: string, value: unknown, expected: string): void => {
      const [finding] = humanResultFailure(reason, path, value, expected, "mesh").errors;
      warnings.push({ ...finding!, severity: "warning" });
    };
    let { root }: IAutoMovieRigPose = pose;
    if (root !== null) {
      const { x, y, z, w } = root.rotation;
      if (M.hypot(x, y, z, w) < 1e-6) {
        warn(
          "The root has a rotation of no length. It is drawn upright.",
          "$input.root.rotation",
          root.rotation,
          "a rotation of unit length",
        );
        root = { ...root, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      }
    }
    const later: Set<string> = new Set();
    for (const { coordinate: { of, axis }, value } of [...pose.values].reverse()) {
      const name: string = axis ? `${of}.${axis}` : of;
      if (later.has(name))
        warn(
          `"${name}" is stated more than once. The last value is drawn.`,
          "$input.values",
          value,
          "one value for each coordinate",
        );
      later.add(name);
    }
    const values: readonly IAutoMovieRigPose.IValue[] = spreadHumanFaceChannels(pose.values, has);
    for (const fault of RigPose.checkRigPose(rig, { root, values })) {
      if (fault.reason === "root") {
        warn(
          `The rotation of the root has the length ${fault.length}. It is drawn as it is stated.`,
          "$input.root.rotation",
          fault.rotation,
          "a rotation of unit length",
        );
        continue;
      }
      const { reason, coordinate, value, taken, least, most } = fault;
      const name: string = coordinate.axis ? `${coordinate.of}.${coordinate.axis}` : coordinate.of;
      if (reason === "name")
        warn(
          `This skin has no "${name}", so its value is not drawn.`,
          "$input.values",
          value,
          "a joint or a channel of this skin",
        );
      // A solved pose is only as exact as this.
      else if (Math.abs(value - taken!) > EXACT)
        warn(
          `The value ${value} of "${name}" is past its limit${reason === "shared" ? " with the other values of this pose" : ""}. It is drawn at ${taken}.`,
          "$input.values",
          value,
          `a value from ${least} to ${most}`,
        );
    }
    return { drawn: { root, values }, warnings };
  };
}

/** Far below what can be seen of an angle in degrees, a way in metres or a share. */
const EXACT: number = 1e-6;
