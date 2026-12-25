import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import { readLinkFrame } from "./readLinkFrame";

const AXES: readonly Vector[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Read the centres and axes of the parts of a mass with their rates at one second.
 *
 * @param placing Bodies that were prepared with their speeds.
 */
export function readMassParts(
  parts: readonly IMassPart[],
  placing: IBodyPlacing,
): IAutoMovieStagingResult<IMassReading> {
  const values: Float64Array = new Float64Array(12 * parts.length);
  const rates: Float64Array = new Float64Array(12 * parts.length);
  for (const [index, { body, link, at }] of parts.entries()) {
    const placed: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = placing.now(
      body,
    );
    if (!placed.success) return placed;
    const { frames, velocities } = placed.value;
    const frame: IAutoMovieRigidTransform = readLinkFrame(frames, link);
    const [x, y, z, a, b, c] = velocities!.subarray(6 * link, 6 * link + 6);
    const turning: Vector = {
      x: a! / Rotation.RAD2DEG,
      y: b! / Rotation.RAD2DEG,
      z: c! / Rotation.RAD2DEG,
    };
    const part: IAutoMovieRigidTransform = Rigid.prepareCompose(frame)(at);
    const direct: (local: Vector) => Vector = Rigid.prepareDirection(part);
    const write = (place: number, value: Vector, rate: Vector): void => {
      values.set([value.x, value.y, value.z], 12 * index + place);
      rates.set([rate.x, rate.y, rate.z], 12 * index + place);
    };
    write(
      0,
      part.position,
      V.add(
        { x: x!, y: y!, z: z! },
        V.cross(turning, V.subtract(part.position, frame.position)),
      ),
    );
    for (const [axis, unit] of AXES.entries()) {
      const direction: Vector = direct(unit);
      write(3 + 3 * axis, direction, V.cross(turning, direction));
    }
  }
  return { success: true, value: { values, rates } };
}
