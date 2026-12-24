import type {
  IAutoMovieCompilerReader,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionChecking } from "../../services/AutoMovieKinematicsMotionChecking";
import type { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IPlayback } from "./IPlayback";
import { pointsAt } from "./pointsAt";
import { prepareStagedMotion } from "./prepareStagedMotion";
import { readStagedMotion } from "./readStagedMotion";
import { stagedFinding } from "./stagedFinding";

/**
 * Test a motion, prepare it and give a reader of it.
 *
 * A reading has no way to tell of a fault. So whatever could be wrong is asked here: the form
 * of the motion and the asked numbers. A number of no body is left out.
 */
export function prepareMotionReader(
  props: AutoMovieKinematicsMotionPlaying.IProps,
): IAutoMovieStagingResult<Reader, Reader | null> {
  const checked: IAutoMovieStagingResult<IAutoMovieStagedMotion> = AutoMovieKinematicsMotionChecking.check(
    { motion: props.motion },
  );
  if (!checked.success) return checked;
  const { bodies } = checked.value;
  const errors: StagedFinding[] = [];
  const asked: boolean[] = bodies.map(() => props.bodies === undefined);
  for (const [index, number] of (props.bodies ?? new Int32Array(0)).entries())
    if (pointsAt(number, bodies.length)) asked[number] = true;
    else
      errors.push(stagedFinding("AutoMovieKinematicsMotionPlaying.prepare", {
        kind: "reference",
        segments: ["bodies", index],
        value: number,
        expected: `The number of one of ${bodies.length} bodies`,
        reason: `The motion has no body with the number ${number}. The others are read.`,
        fix: "Ask for a body that the motion has.",
      }));

  const playback: IPlayback = prepareStagedMotion(checked.value, asked);
  const read = (
    request: AutoMovieKinematicsMotionPlaying.IRead,
  ): IAutoMovieStagedSample =>
    readStagedMotion(
      playback,
      request.second,
      request.side ?? "right",
      request.rates ?? false,
    );
  return answerWith({ read, batch: (requests) => requests.map(read) }, errors);
}

type Reader = IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>;
