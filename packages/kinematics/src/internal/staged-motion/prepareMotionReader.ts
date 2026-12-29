import type {
  IAutoMovieCompilerReader,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { firstExistence } from "../frame-reading/firstExistence";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IPlayback } from "./IPlayback";
import { pointsAt } from "./pointsAt";
import { prepareStagedMotion } from "./prepareStagedMotion";
import { readStagedMotion } from "./readStagedMotion";
import { stagedFinding } from "./stagedFinding";

/**
 * Prepare a motion and give a reader of it.
 *
 * A reading has no way to tell of a fault, so the asked numbers are tested here. A number of no
 * body is left out. The form of a motion is tested where it comes out of a file.
 */
export function prepareMotionReader(
  props: AutoMovieKinematicsMotionPlaying.IProps,
): IAutoMovieStagingResult<Reader, Reader> {
  const { bodies } = props.motion;
  const errors: StagedFinding[] = [];
  const selected = props.bodies;
  const asked: boolean[] = new Array<boolean>(bodies.length).fill(selected === undefined);
  if (selected) for (const [index, number] of selected.entries()) {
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
  }

  const playback: IPlayback = prepareStagedMotion(props.motion, asked);
  let firstOf: ReturnType<typeof firstExistence> | undefined;
  const read = (
    request: AutoMovieKinematicsMotionPlaying.IRead,
  ): IAutoMovieStagedSample =>
    readStagedMotion(
      playback,
      request.second,
      request.side ?? "right",
      request.rates ?? false,
      undefined,
      request.stated ? (firstOf ??= firstExistence(props.motion)) : undefined,
    );
  const batch = (
    requests: readonly AutoMovieKinematicsMotionPlaying.IRead[],
  ): IAutoMovieStagedSample[] => {
    if (requests.length === 0) return [];
    const cursor: Int32Array = new Int32Array(playback.groups.length);
    return requests.map((request) =>
      readStagedMotion(
        playback,
        request.second,
        request.side ?? "right",
        request.rates ?? false,
        cursor,
        request.stated ? (firstOf ??= firstExistence(props.motion)) : undefined,
      ),
    );
  };
  return answerWith({ read, batch }, errors);
}

type Reader = IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>;
