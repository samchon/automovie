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
import { endStagedMotion } from "./endStagedMotion";
import { placeEvents } from "./placeEvents";
import { spanOf } from "./spanOf";
import { stagedFinding } from "./stagedFinding";
import { turnFrames } from "./turnFrames";
import { writeCoordinates } from "./writeCoordinates";
import { writeEvents } from "./writeEvents";
import { writeLoads } from "./writeLoads";
import { writeLoose } from "./writeLoose";
import { writeOrders } from "./writeOrders";
import { writePlacements } from "./writePlacements";
import { writeRelations } from "./writeRelations";

const PRODUCER: string = "AutoMovieKinematicsMotionWriting.write";

/**
 * Put curves, stored states, holders, relations, events and loads into one motion.
 *
 * Each step stands on a sound result of those before it, so the findings of one step are
 * returned together and the next step is not begun. The motion is written first without
 * its events and loads. The players of that form tell where a relation begins, whether a
 * change of a holder moves a body, and in which axes a load is written.
 */
export function writeStagedMotion(props: AutoMovieKinematicsMotionWriting.IProps): IAutoMovieStagingResult<IAutoMovieStagedMotion> {
  const { staging, schedule, end = schedule.seconds[1]! } = props;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  checkWriting(props, report);
  if (errors.length) return { success: false, value: null, errors };

  const interval: IAutoMovieMotionInterval = { start: schedule.seconds[0]!, end };
  const { pieces, loose, masses, events: impacts } = endStagedMotion(props, end);
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  if (!held.success) return held;
  const spans: readonly (readonly IAutoMovieMotionInterval[])[] = staging.bodies.map(({ from, to }) => {
    const span: IAutoMovieMotionInterval | null = spanOf(schedule, from, to, [], end);
    return span ? [span] : [];
  });
  const entries: readonly (readonly IAutoMovieResolvedPieces[])[] = staging.bodies.map((_, body) =>
    pieces.filter((one) => one.body === body).sort((a, b) => a.interval.start - b.interval.start));
  for (const [body, [span]] of spans.entries()) checkCoverage(staging, schedule, end, body, span ?? null, entries[body]!, held.value, report);
  const parts: readonly IAutoMovieStagedBody["loose"][] = staging.bodies.map((body, number) => writeLoose(body, number, spans[number]!, loose, report));
  if (errors.length) return { success: false, value: null, errors };

  const list: CurveList = new CurveList();
  const instants: InstantList = new InstantList(staging, schedule, interval);
  const { relations, numbers } = writeRelations(staging, schedule, interval, list, instants, report);
  const bodies: readonly IAutoMovieStagedBody[] = staging.bodies.map((body, number) => ({
    id: body.id, rig: body.rig, exists: spans[number]!, loose: parts[number]!,
    ...writeCoordinates(body, entries[number]!, list, report),
    placements: writePlacements(staging, entries[number]!, numbers, list, report),
  }));
  const orders: IAutoMovieStagedMotion["orders"] = writeOrders(interval, bodies, report);
  const moments: readonly IAutoMovieStagedEvent[] = writeEvents(staging, schedule, interval, impacts, numbers, report);
  if (errors.length) return { success: false, value: null, errors };

  const motion: IAutoMovieStagedMotion = {
    type: "staged-motion", staging: staging.staging.id, digest: "", interval,
    curves: list.curves, bodies, orders, relations, events: [], instants: instants.instants,
  };
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!player.success) return player;
  const edged: readonly number[] = Array.from(new Set(moments.flatMap(({ kind, relation }) => (relation >= 0 && (kind === "begin" || kind === "end") ? [relation] : []))));
  const leading = turnFrames(PRODUCER, motion, edged.map((number) => relations[number]!.a), edged.map((number) => ["statements", numbers.indexOf(number), "a"]));
  if (!leading.success) return leading;
  const events: readonly IAutoMovieStagedEvent[] = placeEvents(staging, numbers, moments, new Map(edged.map((number, index) => [number, leading.value[index]!])));
  checkSeams(motion, events, player.value.read, report);
  if (errors.length) return { success: false, value: null, errors };
  const borne = writeLoads(PRODUCER, staging, schedule, masses, { ...motion, events }, numbers, list);
  if (!borne.success) return borne;
  const whole: IAutoMovieStagedMotion = { ...motion, curves: list.curves, relations: borne.value, events };
  return { success: true, value: { ...whole, digest: digestStagedMotion(whole) } };
}
