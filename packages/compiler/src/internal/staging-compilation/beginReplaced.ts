import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagedState,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";

import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { IReplaced } from "./IReplaced";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";
import { placeFinding } from "./placeFinding";
import { readPose } from "./readPose";
import { stagingFinding } from "./stagingFinding";
import { standAtOrigin } from "./standAtOrigin";
import { tellReplaced } from "./tellReplaced";

/**
 * Begin the bodies of a change where those that end were, moving as they moved.
 *
 * The root of a new body takes the place, the speed and the turning speed of its frame. A
 * coordinate that both rigs have goes on with its value and its rate, and every other one begins at
 * rest. So a body that is exchanged for another form of itself goes on in its pose.
 *
 * What the bodies hand over is read from the left of the second. So it needs their finished
 * movement up to there and nothing behind it.
 *
 * Every body gets a state. What it lacks, and what the new bodies do not have of the old ones
 * together, is told at the change.
 *
 * @param pieces The movement as it is played, finished up to the change for the bodies that end.
 * @param change Number of the statement.
 */
export function beginReplaced(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  change: number,
): IReplaced {
  const { passes, staging, schedule } = timed;
  const { statement, frames, from, bodies: named }: IAutoMovieResolvedStatement = staging.statements[change]!;
  const second: number = schedule.seconds[from]!;
  const tell = (finding: IPasses.IFinding): void => passes.tell(
    placeFinding(staging, change, finding),
  );
  const count: number = statement.type === "replace"
    ? statement.ends.length
    : 0;
  // Of two changes that begin or end one body the first one counts, and only its moment is that of the body.
  const ended: readonly number[] = [...new Set(named.slice(0, count))].filter(
    (body) => staging.bodies[body]!.to === from,
  );
  const begun: readonly number[] = [...new Set(named.slice(count))].filter(
    (body) => staging.bodies[body]!.from === from,
  );

  const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: ended,
    second,
    side: "left",
  });
  if (!read.success) read.errors.forEach(tell);
  const before: readonly IAutoMovieResolvedPose.IBody[] = read.success
    ? read.value.bodies
    : [];

  const bodies: Int32Array = new Int32Array(staging.bodies.length).fill(-1);
  const after: IAutoMovieResolvedPose.IBody[] = [];
  const states: IAutoMovieStagedState.IBody[] = [];
  for (const body of begun) {
    const place: number = named.indexOf(body, count) - count;
    const pose: IAutoMovieResolvedPose.IBody = beginAt(
      body,
      frames[place]!,
      place,
    );
    const { id, rig } = staging.bodies[body]!;
    const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree(
      { rig, pose, want: { velocities: true } },
    );
    if (!swept.success) swept.errors.forEach(tell);
    after.push(pose);
    if (!swept.success) continue;
    bodies[body] = states.length;
    states.push({
      id,
      rig,
      sample: sampleOf(rig, pose, swept.value),
      held: null,
    });
  }
  if (before.length > 0) tellReplaced(timed, change, before, after);
  return { moment: from, state: { bodies: states, relations: [] }, bodies };

  function beginAt(
    body: number,
    frame: IAutoMovieResolvedFrame,
    place: number,
  ): IAutoMovieResolvedPose.IBody {
    const rest: IAutoMovieResolvedPose.IBody = standAtOrigin(staging, body);
    const old: IAutoMovieResolvedPose.IBody | undefined = before.find(
      (one) => frame.type !== "derived" && one.body === frame.body,
    );
    const moving: IAutoMovieStagingResult<readonly IMoving[]> | null =
      old === undefined
        ? null
        : frameMotion(timed, pieces, [frame], second, "left");
    if (old === undefined || moving === null || !moving.success) {
      if (moving?.success === false) moving.errors.forEach(tell);
      tell(
        stagingFinding({
          kind: "missing",
          segments: ["begins", place, "at"],
          value: staging.bodies[body]!.id,
          expected: "A frame of a body that ends here and whose place is known",
          reason: `Nothing tells where "${staging.bodies[body]!.id}" begins at ${second} s, because the body that it takes the place of has none. It begins at the origin of the world, at rest.`,
          fix: "Place the body that ends, or name another frame.",
        }),
      );
      return rest;
    }
    const [{ at, velocity }] = moving.value as readonly [IMoving];
    const { coordinates } = staging.bodies[body]!.rig;
    const own = staging.bodies[old.body]!.rig.coordinates;
    const values: Float64Array = rest.values.slice();
    const rates: Float64Array = new Float64Array(values.length);
    coordinates.forEach((
      { of, axis, unit, motion, least, most },
      coordinate,
    ): void => {
      const same: number = own.findIndex((one) => one.of === of && one.axis === axis && one.unit === unit && one.motion === motion);
      if (same === -1) return;
      const value: number = old.values[same]!;
      values[coordinate] = Math.max(least, Math.min(most, value));
      if (values[coordinate] === value) {
        rates[coordinate] = old.rates?.[same] ?? 0;
        return;
      }
      tell(
        stagingFinding({
          kind: "range",
          segments: ["begins", place, "body"],
          value,
          expected: `A value from ${least} to ${most}`,
          reason: `"${of}${axis === null ? "" : `.${axis}`}" has come to ${value} in the body that ends, which the rig of "${staging.bodies[body]!.id}" does not reach. It begins at ${values[coordinate]} and stands still.`,
          fix: "Give both rigs the same range there, or lead the first body to a pose that the second one can take.",
        }),
      );
    });
    return { body, root: at, values, velocity, rates };
  }
}

/** Write a pose as a motion hands it on, with every loose part in its rest shape on the root. */
function sampleOf(
  rig: IAutoMovieResolvedRig,
  { root, velocity, values, rates }: IAutoMovieResolvedPose.IBody,
  swept: AutoMovieKinematicsTreeSweep.ISweep,
): IAutoMovieStagedSampleBody {
  const loose: readonly { readonly places: Float32Array; readonly speeds: Float32Array }[] = (rig.rig.loose ?? []).map((
    part,
  ) => {
    // Loose joints have no points of their own. Their places are those of the links.
    const rest: Float64Array = part.type === "joints" ? new Float64Array(0) : part.rest;
    const [places, speeds]: readonly [Float32Array, Float32Array] = [new Float32Array(rest.length), new Float32Array(rest.length)];
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let at: number = 0; at < rest.length; at += 3) {
      const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(root.rotation, { x: rest[at]!, y: rest[at + 1]!, z: rest[at + 2]! });
      const place: IAutoMovieVector3 = AutoMovieGeometryVector3.add(root.position, arm);
      // Each point turns with the body about its root, so a part that turns is not torn.
      const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        velocity?.linear ?? zero, AutoMovieGeometryVector3.cross(velocity?.angular ?? zero, arm), AutoMovieGeometryMath.radians(1),
      );
      places.set([place.x, place.y, place.z], at);
      speeds.set([speed.x, speed.y, speed.z], at);
    }
    return { places, speeds };
  });
  return {
    type: "present",
    frames: swept.frames,
    velocities: swept.velocities,
    values,
    rates,
    loose: loose.map(({ places }) => places),
    looseSpeeds: loose.map(({ speeds }) => speeds),
    cells: loose.map(() => null),
  };
}
