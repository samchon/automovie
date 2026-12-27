import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedMotion } from "@automovie/interface";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { createContext } from "../motion-measuring/createContext";
import { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "./acceptStaged";
import { playSquat } from "./playSquat";
import { playSupport } from "./support/playSupport";
import { stageSquat } from "./support/stageSquat";

import { atMoment } from "./trial/atMoment";
import { momentAt } from "./trial/momentAt";
import { timeStaging } from "./trial/timeStaging";

/** Keep the historical four-second squat separate from the two slides on a pad. */
export function sessionTrials(
  input: "squat" | "slides" | "slides-report" | "slides-play" | "slides-held",
  trace?: Parameters<typeof playSupport>[1],
) {
  if (input === "squat") {
    const stage = stageSquat();
    return {
      stage,
      run: () => {
        const played = playSupport(stage, trace);
        return {
          answer: { motion: played.motion, findings: played.findings },
          calls: { ...played.calls, failed: played.failed.length, attempts: played.attempts.length,
            rounds: played.solves.reduce((sum, { solved }) => sum + solved.rounds, 0) },
        };
      },
    };
  }
  const played = playSquat();
  if (input !== "slides") return slideReport(played, input);
  const seconds = slideSeeks(played.motion);
  return {
    stage: { seconds, declaration: played.staging.staging, ways: played.motion.curves.slice(-2) },
    run: () => {
      const context = createContext(played, null);
      const measure = prepareBearingMeasure(context);
      const answer = seconds.map(({ second, side }) =>
        measure.bearing([1], second, side, context.staging.staging.tolerance.distance),
      );
      return { answer: { motion: played.motion, answer }, calls: { bearing: answer.length } };
    },
  };
}

/** Preserve the picture samples and exercise each knot from both sides, including backward seeks. */
function slideSeeks(motion: IAutoMovieStagedMotion) {
  const knots = new Set<number>();
  for (const { times, repeats } of motion.curves)
    for (let pass = 0; pass < (repeats?.count ?? 1); ++pass)
      for (let i = 0; i < times.length; ++i)
        knots.add(AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, i, pass));
  const forward = seenSeconds(motion.interval, knots);
  const shuffled = forward.map((_, i) =>
    forward[i % 2 ? (i - 1) / 2 : forward.length - 1 - i / 2]!);
  return [...forward, ...forward.slice().reverse(), ...shuffled].flatMap(second =>
    (["left", "right"] as const).map(side => ({ second, side })));
}

/** Weigh all four questions together, then repeat with the cold check, write and player included. */
function slideReport(
  played: ReturnType<typeof playSquat>,
  input: "slides-report" | "slides-play" | "slides-held",
) {
  const whole = input !== "slides-report";
  const declaration = played.staging.staging;
  const { staging, schedule, reads } = timeStaging({
    ...declaration, report: ["effort"],
    statements: [
      ...declaration.statements, momentAt("middle", 1),
      {
        type: "keys", id: "squat", body: "slides", rank: 0, pace: { type: "keyed" },
        keys: ["start", "middle", "last"].map((id, index) => ({
          at: atMoment(id),
          values: ["lower", "upper"].map((of) => ({ of, value: index === 1 ? -0.125 : 0, rate: 0 })),
        })),
      },
    ],
  });
  // The fixed pad is at the world origin with no turn. In its frame the same
  // root curves describe the slides. Keep the world-frame conflict in slides-play.
  const original = viewPieces(staging, played.motion);
  const stands = staging.statements.findIndex(({ statement }) =>
    statement.type === "relation" && statement.id === "stands");
  if (input === "slides-held" && stands < 0) throw new Error("The slides need their support.");
  const pieces = input === "slides-held"
    ? original.map((piece) => piece.body === 1 ? { ...piece, holder: stands } : piece)
    : original;
  const interval = played.motion.interval;
  const stage = { declaration: staging.staging, pieces, whole };
  const report = (motion: typeof played.motion, checked?: AutoMovieKinematicsBaseChecking.IChecked) =>
    AutoMovieKinematicsStagingReporting.report({
      staging, schedule, motion, reads, laid: null, held: [], rounds: [], masses: [], assumed: [],
      untested: checked?.untested ?? [], violations: checked?.violations, ranges: checked?.ranges,
    });
  return {
    stage,
    run() {
      if (!whole) {
        const answer = report(played.motion);
        acceptStaged(answer);
        return { answer, calls: { playback: 0 } };
      }
      const check = AutoMovieKinematicsBaseChecking.check({
        staging, schedule, reads, pieces, masses: [], clearances: [], wanted: [], interval, last: null,
      });
      const checked = acceptStaged(check);
      const written = AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, loose: [], events: [] });
      const motion = acceptStaged(written);
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      const reader = acceptStaged(prepared);
      const seeks = slideSeeks(motion);
      const samples = seeks.map(({ second, side }) => reader.read({ second, side, rates: true }));
      const result = report(motion, checked);
      acceptStaged(result);
      const answer = {
        written, seeks, samples, result, violations: checked.violations, untested: checked.untested, spans: checked.spans,
        warnings: [check.warnings, prepared.warnings],
      };
      return { answer, calls: { playback: samples.length } };
    },
  };
}
