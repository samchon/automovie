import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { acceptStaged } from "./acceptStaged";
import { readStaged } from "./readStaged";

/**
 * Write a staging whose bodies stay in their first pose up to a second, so that
 * a test has a motion without a solve. `until` writes it up to an earlier second.
 */
export function writeRest(declared: IAutoMovieStaging, end: number, shift = 0, until: number = end): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> {
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
    ...declared, end: { type: "instant", id: "last" },
    statements: [
      { type: "instant", id: "start", location: declared.location, at: { type: "second", second: 0 } },
      { type: "instant", id: "last", location: declared.location, at: { type: "second", second: end } },
    ],
  }));
  const constant = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
    kind, width: values.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, end),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  });
  const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? end));
  const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => {
    const { position, rotation } = declared.bodies[index]?.start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    return {
      body: index, interval: { start: 0, end }, holder: -1,
      place: constant("place", [position.x + shift, position.y, position.z]),
      attitude: constant("attitude", [rotation.x, rotation.y, rotation.z, rotation.w]),
      coordinates: body.rig.coordinates.map(() => null), still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
    };
  });
  return AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, masses: [], loose: [], events: [], ...(until === end ? {} : { end: until }) });
}
