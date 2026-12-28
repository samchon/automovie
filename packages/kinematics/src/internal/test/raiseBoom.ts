import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { EXCAVATOR_DIGS_STAGING } from "./EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "./acceptStaged";
import { readStaged } from "./readStaged";

/**
 * Six seconds in which only the first driven hinge moves: from -20 degrees over a
 * highest value at 3 seconds and back, along a parabola.
 */
export function raiseBoom(highest: number, extraMoments: number = 0, rig?: IAutoMovieRig): AutoMovieKinematicsBaseChecking.IProps {
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
    ...EXCAVATOR_DIGS_STAGING, clearance: null,
    bodies: EXCAVATOR_DIGS_STAGING.bodies.map((body) =>
      body.id === "excavator" && rig ? { ...body, rig } : body),
    statements: [
      ...EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant"),
      ...Array.from({ length: extraMoments }, (_, i) => ({
        type: "instant" as const, id: "cut-" + i,
        at: { type: "second" as const, second: 6 * (i + 1) / (extraMoments + 1) },
      })),
    ],
  }));
  const interval: IAutoMovieMotionInterval = { start: 0, end: 6 };
  const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? interval.end));
  const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
  const curve = (kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve => ({
    kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, 6), coefficients: Float64Array.from(rows.flat()),
  });
  const rise: number = highest + 20;
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => ({
    body: index, interval, holder: -1,
    place: curve("place", [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]),
    attitude: curve("attitude", [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]),
    still: Float64Array.from(body.rig.coordinates, (one) => (one.of === "stick" ? 70 : one.rest)),
    coordinates: body.rig.coordinates.map((one) => (one.of === "boom" ? curve("scalar", [[-20, (2 * rise) / 3, -rise / 9, 0]]) : null)),
  }));
  const reads: IAutoMovieResolvedReads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  return { staging, schedule, reads, pieces, masses: [], clearances: [], wanted: [], interval, last: null };
}
