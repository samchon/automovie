import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedBody,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { CurveList } from "./CurveList";
import { InstantList } from "./InstantList";
import type { ReportFinding } from "./ReportFinding";
import { checkCoverage } from "./checkCoverage";
import { checkSeams } from "./checkSeams";
import { checkWriting } from "./checkWriting";
import { digestStagedMotion } from "./digestStagedMotion";
import { placeEvents } from "./placeEvents";
import { spanOf } from "./spanOf";
import { stagedFinding } from "./stagedFinding";
import { writeCoordinates } from "./writeCoordinates";
import { writeEvents } from "./writeEvents";
import { writeOrders } from "./writeOrders";
import { writePlacements } from "./writePlacements";
import { writeRelations } from "./writeRelations";

const PRODUCER: string = "AutoMovieKinematicsMotionWriting.write";

/**
 * Put curves, holders, relations and events into one motion.
 *
 * Each step stands on a sound result of those before it, so the findings of one step are
 * returned together and the next step is not begun. The motion is written first without
 * its events, and the player of that form tells where a relation begins and whether a
 * change of a holder moves a body.
 */
export function writeStagedMotion(props: AutoMovieKinematicsMotionWriting.IProps): IAutoMovieStagingResult<IAutoMovieStagedMotion> {
  const { staging, schedule } = props;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const interval: IAutoMovieMotionInterval = { start: schedule.seconds[0]!, end: schedule.seconds[1]! };
  checkWriting(props, report);
  if ((interval.start <= interval.end) === false)
    report({
      kind: "range", segments: ["end"], value: interval.end, expected: `A second from ${interval.start} on`,
      reason: `The staging ends at ${interval.end} s and begins at ${interval.start} s.`, fix: "Let the staging end behind its begin.",
    });
  if (errors.length) return { success: false, value: null, errors };

  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  if (!held.success) return held;
  const spans: readonly (IAutoMovieMotionInterval | null)[] = staging.bodies.map((body) => spanOf(schedule, body.from, body.to));
  const entries: readonly (readonly IAutoMovieResolvedPieces[])[] = staging.bodies.map((_, body) =>
    props.pieces.filter((one) => one.body === body).sort((a, b) => a.interval.start - b.interval.start));
  for (const [body, span] of spans.entries()) checkCoverage(staging, schedule, body, span, entries[body]!, held.value, report);
  if (errors.length) return { success: false, value: null, errors };

  const list: CurveList = new CurveList();
  const instants: InstantList = new InstantList(staging, schedule);
  const { relations, numbers } = writeRelations(staging, schedule, list, instants, report);
  const bodies: readonly IAutoMovieStagedBody[] = staging.bodies.map((body, number) => ({
    id: body.id, rig: body.rig, exists: spans[number] ? [spans[number]] : [], loose: [],
    ...writeCoordinates(body, entries[number]!, list, report),
    placements: writePlacements(staging, entries[number]!, numbers, list, report),
  }));
  const orders: IAutoMovieStagedMotion["orders"] = writeOrders(interval, bodies, report);
  const moments: readonly IAutoMovieStagedEvent[] = writeEvents(staging, schedule, props.events, numbers, report);
  if (errors.length) return { success: false, value: null, errors };

  const motion: IAutoMovieStagedMotion = {
    type: "staged-motion", staging: staging.staging.id, digest: "", interval,
    curves: list.curves, bodies, orders, relations, events: [], instants: instants.instants,
  };
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!player.success) return player;
  const events: readonly IAutoMovieStagedEvent[] = placeEvents(staging, relations, numbers, moments, player.value.read, report);
  checkSeams(motion, events, player.value.read, report);
  if (errors.length) return { success: false, value: null, errors };
  const whole: IAutoMovieStagedMotion = { ...motion, events };
  return { success: true, value: { ...whole, digest: digestStagedMotion(whole) } };
}
