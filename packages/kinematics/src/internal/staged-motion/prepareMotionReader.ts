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
  const firstOf: ReturnType<typeof firstExistence> = firstExistence(props.motion);
  // Each clock validates its hint against the requested pass and side.
  // A nested read searches independently while the outer read owns the hints.
  let readCursor: Int32Array | undefined;
  let readBusy = false;
  const read = (
    request: AutoMovieKinematicsMotionPlaying.IRead,
  ): IAutoMovieStagedSample => {
    const ownCursor = !readBusy;
    if (ownCursor) readBusy = true;
    try {
      if (ownCursor && readCursor === undefined && playback.groups.length > 0)
        readCursor = new Int32Array(playback.groups.length);
      return readStagedMotion(
        playback,
        request.second,
        request.side ?? "right",
        request.rates ?? false,
        ownCursor ? readCursor : undefined,
        request.stated ? firstOf : undefined,
      );
    } finally {
      if (ownCursor) readBusy = false;
    }
  };
  let batchCursor: Int32Array | undefined;
  let batchBusy: boolean = false;
  const batch = (
    requests: readonly AutoMovieKinematicsMotionPlaying.IRead[],
  ): IAutoMovieStagedSample[] => {
    if (requests.length === 0) return [];
    const ownCursor: boolean = !batchBusy;
    let cursor: Int32Array;
    if (ownCursor) {
      batchBusy = true;
      if (batchCursor === undefined)
        batchCursor = new Int32Array(playback.groups.length);
      else batchCursor.fill(0);
      cursor = batchCursor;
    } else {
      cursor = new Int32Array(playback.groups.length);
    }
    try {
      const out: IAutoMovieStagedSample[] = new Array<IAutoMovieStagedSample>(requests.length);
      for (let i: number = 0; i < requests.length; ++i) {
        const request = requests[i]!;
        out[i] = readStagedMotion(
          playback,
          request.second,
          request.side ?? "right",
          request.rates ?? false,
          cursor,
          request.stated ? firstOf : undefined,
        );
      }
      return out;
    } finally {
      if (ownCursor) batchBusy = false;
    }
  };
  return answerWith({ read, batch }, errors);
}

type Reader = IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>;
