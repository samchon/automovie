import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoordinate,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { inverse, multiply } from "../rotation/quaternion";
import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import type { IRigTwist } from "./IRigTwist";
import { linkTurn } from "./linkTurn";
import { numberRig } from "./numberRig";
import { placeLinks } from "./placeLinks";
import { prepareRigFloor } from "./prepareRigFloor";
import { prepareRigNumbers } from "./prepareRigNumbers";
import { prepareRigTwist } from "./prepareRigTwist";
import { readAxisTurns } from "./readAxisTurns";
import { settleRigValues } from "./settleRigValues";

const STILL: IAutoMovieRigPose = { root: null, values: [] };

/**
 * Prepare the rig of a drawn model for its poses.
 *
 * The values are settled within what the rig admits, the links are placed, the twists read their
 * segments and the floors stop their chains, in this order. A twist or a floor that names what the
 * rig does not have is left out.
 */
export function prepareRigPoser(
  { rig: declared, root, twists: spread = [], floors: stops = [], readings = [] }: IAutoMovieSkinRig,
): IRigPoser {
  const rig: INumberedRig = numberRig(declared);
  const numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(rig.coordinates);
  const last: number = rig.links.length - 1;

  const lay = (
    pose: IAutoMovieRigPose,
    held: ReadonlyMap<string, IAutoMovieRigidTransform> | null,
  ): IPosedRig => {
    const values: Float64Array = settleRigValues(rig, pose, numberOf);
    const frames: Float64Array = new Float64Array(7 * rig.links.length);
    const { position, rotation }: IAutoMovieRigidTransform = pose.root ?? root;
    frames.set([position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w]);
    placeLinks(rig, values, frames, 0, last, null, held);
    return { values, frames };
  };
  const rest: IPosedRig = lay(STILL, null);
  const twists: readonly IRigTwist[] = spread.flatMap((one) => {
    const read: IRigTwist | null = prepareRigTwist(rig, rest.frames, one, numberOf);
    return read ? [read] : [];
  });
  const floors = stops.flatMap((one) => prepareRigFloor(rig, rest, one, numberOf) ?? []);

  return {
    rig,
    rest,
    pose: (pose, held = new Map()): IPosedRig => {
      const posed: IPosedRig = lay(pose, held);
      const { values, frames } = posed;
      const stated: ReadonlySet<number> = new Set(
        twists.length === 0
          ? []
          : pose.values.map(({ coordinate }) => numberOf(coordinate)),
      );
      for (const { follower, link, read } of twists) {
        if (stated.has(follower)) continue;
        const { least, most } = rig.coordinates[follower]!;
        values[follower] = Math.min(most, Math.max(least, read(frames)));
        placeLinks(rig, values, frames, link, rig.links[link]!.last, null, held);
      }
      const lifts: Float64Array = new Float64Array(3 * rig.links.length);
      for (const stop of floors) stop(posed, lifts);
      return posed;
    },
    valueOf,
  };

  function valueOf(name: IAutoMovieRigCoordinate): ((posed: IPosedRig) => number) | null {
    const number: number = numberOf(name);
    if (number >= 0) return ({ values }) => values[number]!;
    const reading = readings.find(({ id }) => id === name.of);
    if (!reading) return null;
    const axis: number = name.axis === undefined && reading.axes.length === 1
      ? 0
      : reading.axes.findIndex(({ id }) => id === name.axis);
    const joint: IAutoMovieRigJoint | undefined = declared.joints?.find(
      ({ id }) => id === reading.joint,
    );
    const child: number = rig.links.findIndex(({ id }) => id === joint?.child);
    if (axis < 0 || !joint || child < 0) return null;
    const { parent } = rig.links[child]!;
    return ({ frames }): number => {
      const from: IAutoMovieQuaternion = multiply(linkTurn(frames, parent), joint.frame.rotation);
      return readAxisTurns(reading.axes, multiply(inverse(from), linkTurn(frames, child)))[axis]!;
    };
  }
}
