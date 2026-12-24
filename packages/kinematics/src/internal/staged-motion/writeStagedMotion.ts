import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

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
import { writeLoads } from "./writeLoads";

/**
 * Put curves, stored states, holders, relations, events and loads into one motion.
 *
 * Each step tells what it finds wrong and hands on what can be played of it, so the next
 * one stands on a sound input and the motion is always written. It is written first without
 * its events and loads. The players of that form tell where a relation begins, whether a
 * change of a holder moves a body, and in which axes a load is written. What no player can
 * read, such as an attitude without length, is given as it came, with the damage named.
 */
export function writeStagedMotion(
  props: AutoMovieKinematicsMotionWriting.IProps,
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const { staging } = props;
  const { impacts, list, masses, motion, numbers, schedule }: ReturnType<typeof writeCurves> = writeCurves(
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
      groups: listStagedGroups(staging, played),
    };
    const value: IAutoMovieStagedMotion = {
      ...whole,
      digest: digestStagedMotion(whole),
    };
    return answerWith(value, errors);
  };
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!player.value) {
    if (!player.success) errors.push(...player.errors);
    return close({ ...motion, events: moments });
  }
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
  checkSeams(staging, motion, events, player.value.read, report);
  const borne = writeLoads(
    PRODUCER,
    staging,
    schedule,
    masses,
    { ...motion, events },
    numbers,
    list,
  );
  // The first frame of a relation was already asked for its events.
  const told: ReadonlySet<string> = new Set(
    leading.errors.map(({ segments }) => segments.join("/")),
  );
  errors.push(
    ...borne.errors.filter(({ segments }) => !told.has(segments.join("/"))),
  );
  return close({
    ...motion,
    curves: list.curves,
    relations: borne.relations,
    events,
  });
}

const PRODUCER: string = "AutoMovieKinematicsMotionWriting.write";
