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
import { answerWith } from "../staged-answers/answerWith";
import { CurveList } from "./CurveList";
import { InstantList } from "./InstantList";
import type { ReportFinding } from "./ReportFinding";
import { admitWriting } from "./admitWriting";
import { checkSeams } from "./checkSeams";
import { coverBody } from "./coverBody";
import { digestStagedMotion } from "./digestStagedMotion";
import { endStagedMotion } from "./endStagedMotion";
import { openRings } from "./openRings";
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
 * Each step tells what it finds wrong and hands on what can be played of it, so the next
 * one stands on a sound input and the motion is always written. It is written first without
 * its events and loads. The players of that form tell where a relation begins, whether a
 * change of a holder moves a body, and in which axes a load is written. What no player can
 * read, such as an attitude without length, is given as it came, with the damage named.
 */
export function writeStagedMotion(props: AutoMovieKinematicsMotionWriting.IProps): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const admitted: ReturnType<typeof admitWriting> = admitWriting(props, report);
  const { staging, schedule, end } = admitted;
  const interval: IAutoMovieMotionInterval = { start: schedule.seconds[0]!, end };
  const { pieces, loose, masses, events: impacts } = endStagedMotion(admitted, end);
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  if (!held.success) errors.push(...held.errors);
  const spans: readonly (readonly IAutoMovieMotionInterval[])[] = staging.bodies.map(({ from, to }) => {
    const span: IAutoMovieMotionInterval | null = spanOf(schedule, from, to, [], end);
    return span ? [span] : [];
  });
  const entries: readonly (readonly IAutoMovieResolvedPieces[])[] = spans.map(([span], body) => coverBody(
    staging, schedule, end, body, span ?? null,
    pieces.filter((one) => one.body === body).sort((a, b) => a.interval.start - b.interval.start), held.value ?? [], report,
  ));
  const parts: readonly IAutoMovieStagedBody["loose"][] = staging.bodies.map((body, number) => writeLoose(body, number, spans[number]!, loose, report));

  const list: CurveList = new CurveList();
  const instants: InstantList = new InstantList(staging, schedule, interval);
  const { relations, numbers } = writeRelations(staging, schedule, interval, list, instants, report);
  const bodies: readonly IAutoMovieStagedBody[] = openRings(interval, staging.bodies.map((body, number) => ({
    id: body.id, rig: body.rig, exists: spans[number]!, loose: parts[number]!,
    ...writeCoordinates(body, entries[number]!, list, report),
    placements: writePlacements(staging, entries[number]!, numbers, spans, list, report),
  })), report);
  const orders: IAutoMovieStagedMotion["orders"] = writeOrders(interval, bodies);
  const moments: readonly IAutoMovieStagedEvent[] = writeEvents(staging, schedule, interval, impacts, numbers, report);

  const motion: IAutoMovieStagedMotion = {
    type: "staged-motion", staging: staging.staging.id, digest: "", interval,
    curves: list.curves, bodies, orders, relations, events: [], instants: instants.instants,
  };
  const close = (whole: IAutoMovieStagedMotion): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> => {
    const value: IAutoMovieStagedMotion = { ...whole, digest: digestStagedMotion(whole) };
    return answerWith(value, errors);
  };
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!player.value) {
    if (!player.success) errors.push(...player.errors);
    return close({ ...motion, events: moments });
  }
  const edged: readonly number[] = Array.from(new Set(moments.flatMap(({ kind, relation }) => (relation >= 0 && (kind === "begin" || kind === "end") ? [relation] : []))));
  const leading = turnFrames(PRODUCER, motion, edged.map((number) => relations[number]!.a), edged.map((number) => ["statements", numbers.indexOf(number), "a"]));
  errors.push(...leading.errors);
  const events: readonly IAutoMovieStagedEvent[] = placeEvents(staging, numbers, moments, new Map(edged.map((number, index) => [number, leading.turners[index]!])));
  checkSeams(staging, motion, events, player.value.read, report);
  const borne = writeLoads(PRODUCER, staging, schedule, masses, { ...motion, events }, numbers, list);
  // The first frame of a relation was already asked for its events.
  const told: ReadonlySet<string> = new Set(leading.errors.map(({ segments }) => segments.join("/")));
  errors.push(...borne.errors.filter(({ segments }) => !told.has(segments.join("/"))));
  return close({ ...motion, curves: list.curves, relations: borne.relations, events });
}
