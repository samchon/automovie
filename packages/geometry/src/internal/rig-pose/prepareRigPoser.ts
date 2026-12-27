import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoordinate,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { inverse, multiply } from "../rotation/quaternion";
import type { IFollowerOrder } from "./IFollowerOrder";
import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import type { IPreparedRigPoser } from "./IPreparedRigPoser";
import type { IRigPoseInspection } from "./IRigPoseInspection";
import type { IRigTwist } from "./IRigTwist";
import type { IRigValueReader } from "./IRigValueReader";
import { inspectRigPose } from "./inspectRigPose";
import { linkTurn } from "./linkTurn";
import { numberRig } from "./numberRig";
import { placeLinks } from "./placeLinks";
import { prepareFollowerOrder } from "./prepareFollowerOrder";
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
): IPreparedRigPoser {
  // Keep the same joint table for numbering, readings and every placement.
  const rig: INumberedRig = numberRig({ ...declared });
  const numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(
    rig.coordinates,
  );
  const orderOf: (stated: ReadonlySet<number>) => IFollowerOrder = prepareFollowerOrder(
    rig,
  );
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
  const readingReaders: Map<string, Map<string | undefined, IRigValueReader>> = new Map();
  const seenReadings: Set<string> = new Set();
  for (const reading of readings) {
    if (seenReadings.has(reading.id)) continue;
    seenReadings.add(reading.id);
    const joint: IAutoMovieRigJoint | undefined = jointById.get(reading.joint);
    const child: number | undefined = joint
      ? linkIndexById.get(joint.child)
      : undefined;
    if (!joint || child === undefined) continue;
    const { parent } = rig.links[child]!;
    const axes: Map<string | undefined, IRigValueReader> = new Map();
    readingReaders.set(reading.id, axes);
    const angles = ({ frames }: IPosedRig): readonly number[] => {
      const from: IAutoMovieQuaternion = multiply(
        linkTurn(frames, parent),
        joint.frame.rotation,
      );
      return readAxisTurns(
        reading.axes,
        multiply(inverse(from), linkTurn(frames, child)),
      );
    };
    reading.axes.forEach(({ id }, axis): void => {
      if (axes.has(id)) return;
      const reader: IRigValueReader = Object.assign(
        (posed: IPosedRig): number => angles(posed)[axis]!,
        { reading: { angles, axis } },
      );
      axes.set(id, reader);
      if (reading.axes.length === 1) axes.set(undefined, reader);
    });
  }

  const lay = (
    values: Float64Array,
    { position, rotation }: IAutoMovieRigidTransform,
    held: ReadonlyMap<string, IAutoMovieRigidTransform> | null,
  ): IPosedRig => {
    const frames: Float64Array = new Float64Array(7 * rig.links.length);
    frames.set([
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ]);
    placeLinks(rig, values, frames, 0, last, null, held);
    return { values, frames };
  };
  const rest: IPosedRig = lay(
    settleRigValues(rig, STILL, numberOf, orderOf),
    root,
    null,
  );
  const twists: readonly IRigTwist[] = spread.flatMap((one) => {
    const read: IRigTwist | null = prepareRigTwist(
      rig,
      rest.frames,
      one,
      numberOf,
    );
    return read ? [read] : [];
  });
  const floors = stops.flatMap(
    (one) => prepareRigFloor(rig, rest, one, numberOf) ?? [],
  );
  const floorLifts: Float64Array | null =
    floors.length > 0 ? new Float64Array(3 * rig.links.length) : null;

  function place(
    values: Float64Array,
    origin: IAutoMovieRigidTransform,
    stated: Pick<ReadonlySet<number>, "has"> | null,
    held: ReadonlyMap<string, IAutoMovieRigidTransform> | null,
  ): IPosedRig {
    const posed: IPosedRig = lay(values, origin, held);
    for (const { follower, link, read } of twists) {
      if (stated?.has(follower)) continue;
      const { least, most } = rig.coordinates[follower]!;
      values[follower] = Math.min(most, Math.max(least, read(posed.frames)));
      placeLinks(
        rig,
        values,
        posed.frames,
        link,
        rig.links[link]!.last,
        null,
        held,
      );
    }
    if (floorLifts !== null) {
      floorLifts.fill(0);
      for (const stop of floors) stop(posed, floorLifts);
    }
    return posed;
  }

  return {
    rig,
    rest,
    numberOf,
    pose: (pose, held): IPosedRig => {
      const values: Float64Array = settleRigValues(rig, pose, numberOf, orderOf);
      const stated: Set<number> | null = twists.length ? new Set() : null;
      if (stated)
        for (const entry of pose.values) stated.add(numberOf(entry.coordinate));
      return place(values, pose.root ?? root, stated, held ?? null);
    },
    inspect: (pose): IRigPoseInspection => {
      const { values, faults, last } = inspectRigPose(
        rig,
        pose,
        numberOf,
        orderOf,
      );
      const { position, rotation } = pose.root ?? root;
      const origin: IAutoMovieRigidTransform = {
        position: { ...position },
        rotation: { ...rotation },
      };
      return {
        values,
        faults,
        place: (held): IPosedRig =>
          place(values.slice(), origin, last, held ?? null),
      };
    },
    valueOf,
  };

  function valueOf(name: IAutoMovieRigCoordinate): IRigValueReader | null {
    const number: number = numberOf(name);
    if (number >= 0) return coordinateReaders[number]!;
    return readingReaders.get(name.of)?.get(name.axis) ?? null;
  }
}
