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
  // Keep the same joint table for numbering, readings and every placement.
  const rig: INumberedRig = numberRig({ ...declared });
  const numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(rig.coordinates);
  const last: number = rig.links.length - 1;

  // Pre-index value readers once at prepare time for O(1) lookup.
  const coordinateReaders: readonly ((posed: IPosedRig) => number)[] = rig.coordinates.map(
    (_, index) => ({ values }: IPosedRig): number => values[index]!,
  );
  const jointById: Map<string, IAutoMovieRigJoint> = new Map();
  for (const joint of rig.rig.joints ?? []) {
    if (!jointById.has(joint.id)) jointById.set(joint.id, joint);
  }
  const linkIndexById: Map<string, number> = new Map();
  for (let index: number = 0; index < rig.links.length; ++index) {
    const id: string = rig.links[index]!.id;
    if (!linkIndexById.has(id)) linkIndexById.set(id, index);
  }
  const readingReaders: Map<string, (posed: IPosedRig) => number> = new Map();
  const seenReadings: Set<string> = new Set();
  for (const reading of readings) {
    if (seenReadings.has(reading.id)) continue;
    seenReadings.add(reading.id);
    const joint: IAutoMovieRigJoint | undefined = jointById.get(reading.joint);
    const child: number | undefined = joint ? linkIndexById.get(joint.child) : undefined;
    if (!joint || child === undefined) continue;
    const { parent } = rig.links[child]!;
    reading.axes.forEach(({ id: axisId }, axisIndex): void => {
      const reader = ({ frames }: IPosedRig): number => {
        const from: IAutoMovieQuaternion = multiply(linkTurn(frames, parent), joint.frame.rotation);
        return readAxisTurns(reading.axes, multiply(inverse(from), linkTurn(frames, child)))[axisIndex]!;
      };
      const axisKey: string = `a:${reading.id}\0${axisId}`;
      if (!readingReaders.has(axisKey)) readingReaders.set(axisKey, reader);
      if (reading.axes.length === 1) {
        const unnamedKey: string = `u:${reading.id}`;
        if (!readingReaders.has(unnamedKey)) readingReaders.set(unnamedKey, reader);
      }
    });
  }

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
  const floorLifts: Float64Array | null =
    floors.length > 0 ? new Float64Array(3 * rig.links.length) : null;

  return {
    rig,
    rest,
    pose: (pose, held = new Map()): IPosedRig => {
      const posed: IPosedRig = lay(pose, held);
      const { values, frames } = posed;
      if (twists.length > 0) {
        const stated: Set<number> = new Set();
        for (const entry of pose.values) stated.add(numberOf(entry.coordinate));
        for (const { follower, link, read } of twists) {
          if (stated.has(follower)) continue;
          const { least, most } = rig.coordinates[follower]!;
          values[follower] = Math.min(most, Math.max(least, read(frames)));
          placeLinks(rig, values, frames, link, rig.links[link]!.last, null, held);
        }
      }
      if (floorLifts !== null) {
        floorLifts.fill(0);
        for (const stop of floors) stop(posed, floorLifts);
      }
      return posed;
    },
    valueOf,
  };

  function valueOf(name: IAutoMovieRigCoordinate): ((posed: IPosedRig) => number) | null {
    const number: number = numberOf(name);
    if (number >= 0) return coordinateReaders[number]!;
    const key: string =
      name.axis === undefined ? `u:${name.of}` : `a:${name.of}\0${name.axis}`;
    return readingReaders.get(key) ?? null;
  }
}
