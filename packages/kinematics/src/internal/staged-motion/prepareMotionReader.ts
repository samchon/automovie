import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerReader,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionChecking } from "../../services/AutoMovieKinematicsMotionChecking";
import type { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlayback } from "./IPlayback";
import { pointsAt } from "./pointsAt";
import { prepareStagedMotion } from "./prepareStagedMotion";
import { readStagedMotion } from "./readStagedMotion";
import { stagedFinding } from "./stagedFinding";

/**
 * Test a motion, prepare it and give a reader of it.
 *
 * A reading has no way to refuse. So whatever could refuse one is asked here: the form
 * of the motion, the asked numbers, and the sweep over each rig once in its rest pose.
 */
export function prepareMotionReader(
  props: AutoMovieKinematicsMotionPlaying.IProps,
): IAutoMovieStagingResult<IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>> {
  const checked: IAutoMovieStagingResult<IAutoMovieStagedMotion> = AutoMovieKinematicsMotionChecking.check({ motion: props.motion });
  if (!checked.success) return checked;
  const { bodies } = checked.value;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const asked: boolean[] = bodies.map(() => props.bodies === undefined);
  for (const [index, number] of (props.bodies ?? new Int32Array(0)).entries())
    if (pointsAt(number, bodies.length)) asked[number] = true;
    else
      errors.push(stagedFinding("AutoMovieKinematicsMotionPlaying.prepare", {
        kind: "reference",
        segments: ["bodies", index],
        value: number,
        expected: `The number of one of ${bodies.length} bodies`,
        reason: `The motion has no body with the number ${number}.`,
        fix: "Ask for a body that the motion has.",
      }));
  if (errors.length) return { success: false, value: null, errors };

  const playback: IPlayback = prepareStagedMotion(checked.value, asked);
  const rigs: Set<IAutoMovieResolvedRig> = new Set(bodies.flatMap((body, number) => (playback.coordinates[number] ? [body.rig] : [])));
  for (const rig of rigs) {
    const values: Float64Array = Float64Array.from(rig.coordinates, (one) => one.rest);
    const root = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const swept = AutoMovieKinematicsTreeSweep.sweep({ rig, want: {}, pose: { body: 0, root, values, velocity: null, rates: null } });
    if (!swept.success) return swept;
  }
  const read = (request: AutoMovieKinematicsMotionPlaying.IRead): IAutoMovieStagedSample =>
    readStagedMotion(playback, request.second, request.side ?? "right", request.rates ?? false);
  return { success: true, value: { read, batch: (requests) => requests.map(read) } };
}
