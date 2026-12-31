import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieGeometryError,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { ROW_MISS } from "../figure-rig/ROW_MISS";
import { activateHumanCalves } from "../muscle-bellies/activateHumanCalves";
import { humanResultFailure } from "../result/humanResultFailure";
import { spreadHumanFaceChannels } from "./spreadHumanFaceChannels";

/**
 * Read which pose a skin draws of the one that it is asked for, and tell the difference.
 *
 * Every pose is drawn. A channel that this face lacks plays on its neighbours. A value past what
 * the rig admits stops there, a value for something that the skin does not have is left out, and of
 * two values for one coordinate the last counts. A root without a rotation stands upright, and one
 * whose rotation has another length than 1 is drawn as it is. A joint of the face that is stated
 * itself stands there, whatever the channels ask that move it otherwise. Each of these is named by a
 * warning.
 */
export function prepareAdmitHumanSkinPose(
  { rig, numberOf, inspect }: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser,
  targets?: readonly IAutoMovieMeshMorphTarget[],
): ISkinPoseReader {
  // The rig is prepared before sampling the shins. A registered or
  // reduced skin may have a channel with no corresponding displacement.
  const missing: number[] = [];
  if (targets)
    for (const { id } of activateHumanCalves.channels) {
      const slot = numberOf({ of: id });
      if (slot < 0) continue;
      // Match the channel spelling used by the shape reader. An exact
      // target, even an empty one, takes precedence over case variants.
      const exact = targets.some(({ name }) => name === id);
      const key = id.toLowerCase();
      if (!targets.some(({ name, positions }) =>
        (exact ? name === id : name.toLowerCase() === key) && positions.some((delta) => delta !== 0)))
        missing.push(slot);
    }
  function keyOf(name: IAutoMovieRigCoordinate): number | string {
    const number: number = numberOf(name);
    // Unresolved coordinates still have distinct names in findings and snapshots.
    return number >= 0 ? number : JSON.stringify([name.of, name.axis]);
  }
  const has = (coordinate: IAutoMovieRigCoordinate): boolean => numberOf(coordinate) >=
    0;
  /** What the channels of the face move, with the coupling by which they do. */
  const driven: ReadonlyMap<number, AutoMovieGeometryRigRoomOperations.RigCoupling> = new Map(
    rig.couplings.flatMap((coupling): [number, AutoMovieGeometryRigRoomOperations.RigCoupling][] => {
      const follower: number | undefined =
        AutoMovieGeometryRigRoomOperations.followersOf(coupling).find((one) => rig.coordinates[one]!.link >= 0);
      return follower !== undefined &&
        AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower).some((one) => rig.coordinates[one]!.link < 0)
        ? [[follower, coupling]]
        : [];
    }),
  );

  return { keyOf, admit };

  function admit(pose: IAutoMovieRigPose): IAdmittedPose {
    const warnings: IAutoMovieGeometryError[] = [];
    const warn = (
      reason: string,
      path: string,
      value: unknown,
      expected: string,
    ): void => {
      const [finding] = humanResultFailure(
        reason,
        path,
        value,
        expected,
        "mesh",
      ).errors;
      warnings.push({ ...finding!, severity: "warning" });
    };
    let { root }: IAutoMovieRigPose = pose;
    if (root !== null) {
      const { x, y, z, w } = root.rotation;
      if (AutoMovieGeometryMath.hypot(x, y, z, w) < 1e-6) {
        warn(
          "The root has a rotation of no length. It is drawn upright.",
          "$input.root.rotation",
          root.rotation,
          "a rotation of unit length",
        );
        root = { ...root, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      }
    }
    const later: Set<number | string> = new Set();
    for (let i: number = pose.values.length - 1; i >= 0; --i) {
      const { coordinate, value } = pose.values[i]!;
      const key: number | string = keyOf(coordinate);
      if (later.has(key)) {
        const { of, axis } = coordinate;
        const name: string = axis ? `${of}.${axis}` : of;
        warn(
          `"${name}" is stated more than once. The last value is drawn.`,
          "$input.values",
          value,
          "one value for each coordinate",
        );
      }
      later.add(key);
    }
    const values: readonly IAutoMovieRigPose.IValue[] = spreadHumanFaceChannels(
      pose.values,
      has,
      (channel, value, taken): void => {
        if (Math.abs(value - taken) > exactness("share"))
          warn(
            `The value ${value} of "${channel}" is past its limit. It is drawn at ${taken}.`,
            "$input.values",
            value,
            "a value from 0 to 1",
          );
      },
    );
    const drawn: IAutoMovieRigPose = { root, values };
    const { faults, values: settled, place } = inspect(drawn);
    for (const fault of faults) {
      if (fault.reason === "root") {
        warn(
          `The rotation of the root has the length ${fault.length}. It is drawn as it is stated.`,
          "$input.root.rotation",
          fault.rotation,
          "a rotation of unit length",
        );
        continue;
      }
      const { reason, coordinate, value, taken, least, most, unit } = fault;
      const name: string = coordinate.axis
        ? `${coordinate.of}.${coordinate.axis}`
        : coordinate.of;
      if (reason === "name")
        warn(
          `This skin has no "${name}", so its value is not drawn.`,
          "$input.values",
          value,
          "a joint or a channel of this skin",
        );
      else if (Math.abs(value - taken!) > exactness(unit!))
        warn(
          `The value ${value} of "${name}" is past its limit${reason === "shared" ? " with the other values of this pose" : ""}. It is drawn at ${taken}.`,
          "$input.values",
          value,
          `a value from ${least} to ${most}`,
        );
    }
    for (const slot of missing)
      if (settled[slot]! > 0)
        warn(
          `This skin has no sampled displacement for "${rig.coordinates[slot]!.of}". Its activation cannot move the surface.`,
          "$input.values",
          settled[slot],
          "a fitted calf target on this skin",
        );
    if (driven.size > 0) {
      const stated: Set<number> = new Set();
      for (const { coordinate } of values) {
        const number: number = numberOf(coordinate);
        if (driven.has(number)) stated.add(number);
      }
      for (const one of stated) {
        const coupling: AutoMovieGeometryRigRoomOperations.RigCoupling = driven.get(one)!;
        const { least, most } = AutoMovieGeometryRigRoomOperations.roomOf(rig, one, settled);
        const asked: number =
          Math.min(
            most,
            Math.max(
              least,
              AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, one, settled)!.value,
            ),
          );
        const drivers: readonly number[] = AutoMovieGeometryRigRoomOperations.leadersOf(coupling, one)
          .filter((leader) => settled[leader] !== rig.coordinates[leader]!.rest);
        if (
          drivers.length > 0 &&
          Math.abs(asked - settled[one]!) > exactness(rig.coordinates[one]!.unit)
        )
          warn(
            `"${nameOf(rig.coordinates[one]!)}" is stated itself. It is drawn at ${settled[one]}, and what else moves it does not count there: ${drivers.map((leader) => `"${nameOf(rig.coordinates[leader]!)}"`).join(", ")}.`,
            "$input.values",
            settled[one],
            "a value for the joint or for what moves it",
          );
      }
    }
    return { drawn, warnings, place };
  }
}

interface ISkinPoseReader {
  readonly keyOf: (name: IAutoMovieRigCoordinate) => number | string;
  readonly admit: (pose: IAutoMovieRigPose) => IAdmittedPose;
}

interface IAdmittedPose {
  readonly drawn: IAutoMovieRigPose;
  readonly warnings: IAutoMovieGeometryError[];
  readonly place: () => AutoMovieGeometryRigPoseOperations.IPosedRig;
}

function nameOf({ of, axis }: IAutoMovieResolvedCoordinate): string {
  return axis ? `${of}.${axis}` : of;
}

/**
 * How far a value may pass its limit without a word: an angle by the 0.001 radians to which a pose
 * is solved, a way in metres or a share by what rounding leaves.
 */
function exactness(unit: AutoMovieStagingUnit): number {
  return unit === "deg" ? ROW_MISS : 1e-6;
}
