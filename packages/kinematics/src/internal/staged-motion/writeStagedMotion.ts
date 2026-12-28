import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionChecking } from "../../services/AutoMovieKinematicsMotionChecking";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { listStagedGroups } from "../group-timing/listStagedGroups";
import { answerWith } from "../staged-answers/answerWith";
import type { ReportFinding } from "./ReportFinding";
import { checkSeams } from "./checkSeams";
import { digestStagedMotion } from "./digestStagedMotion";
import { placeEvents } from "./placeEvents";
import { stagedFinding } from "./stagedFinding";
import { turnFrames } from "./turnFrames";
import { writeCurves } from "./writeCurves";
import { writeEvents } from "./writeEvents";

/**
 * Put curves, stored states, holders, relations and events into one motion.
 *
 * Each step tells what it finds wrong and hands on what can be played of it, so the next
 * one stands on a sound input and the motion is always written. Its form is tested here once, so
 * whoever plays it needs no test. It is written first without
 * its events. The players of that form tell where a relation begins and whether a change of a
 * holder moves a body. What no player can read, such as an attitude without length, is given as
 * it came, with the damage named.
 */
export function writeStagedMotion(
  props: AutoMovieKinematicsMotionWriting.IProps,
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const { staging } = props;
  const { impacts, motion, numbers, schedule }: ReturnType<typeof writeCurves> = writeCurves(
    props,
    report,
  );
  const { relations } = motion;
  const moments: readonly IAutoMovieStagedEvent[] = writeEvents(
    staging,
    schedule,
    motion.interval,
    impacts,
    numbers,
    report,
  );

  const close = (
    played: IAutoMovieStagedMotion,
  ): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> => {
    const whole: IAutoMovieStagedMotion = {
      ...played,
      ...(props.ties && {
        bodies: played.bodies.map((body, index) => {
          const ties = props.ties![index];
          return ties?.length ? { ...body, ties } : body;
        }),
      }),
      groups: listStagedGroups(staging, played),
    };
    const value: IAutoMovieStagedMotion = {
      ...whole,
      digest: digestStagedMotion(whole),
    };
    return answerWith(value, errors);
  };
  const checked = AutoMovieKinematicsMotionChecking.check({ motion });
  if (!checked.success) {
    errors.push(...checked.errors);
    return close({ ...motion, events: moments });
  }
  const { read } = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value;
  const edged: readonly number[] = Array.from(
    new Set(
      moments.flatMap(
        ({ kind, relation }) => (relation >= 0 && (kind === "begin" || kind === "end")
          ? [relation]
          : []),
      ),
    ),
  );
  const leading = turnFrames(
    PRODUCER,
    motion,
    edged.map((number) => relations[number]!.a),
    edged.map((number) => ["statements", numbers.indexOf(number), "a"]),
    staging.staging.tolerance.distance,
  );
  errors.push(...leading.errors);
  const events: readonly IAutoMovieStagedEvent[] = placeEvents(
    staging,
    numbers,
    moments,
    new Map(edged.map((number, index) => [number, leading.turners[index]!])),
  );
  checkSeams(staging, motion, events, read, report, schedule);
  return close({ ...motion, events });
}

const PRODUCER: string = "AutoMovieKinematicsMotionWriting.write";
