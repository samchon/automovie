import type { IAutoMovieStaging, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { playSteps } from "../leg-solving/playSteps";
import { carryMotion } from "./carryMotion";
import { atMoment } from "./trial/atMoment";
import { createDrive } from "./trial/createDrive";
import { spanOf } from "./trial/spanOf";
import { withTimed } from "./trial/withTimed";

/**
 * Reproduce the cart and holder trials with the same staging on both revisions.
 * Warm once outside the clock. The comparison driver alternates the revisions.
 */
export function planTrials(scene: Scene, counting: boolean = false): ITrial {
  const trial: ITrial = scene === "carry" ? carry() : drive(scene, counting);
  trial.run();
  return trial;
}

type Scene = "cart1" | "cart2" | "cart4" | "cart8" | "shared-hit" | "shared-miss" | "named-hit" | "named-miss" | "carry";

interface ITrial {
  readonly stage: unknown;
  run(): { answer: unknown; calls: Record<string, number> };
}

/** Ask for the passenger on both sides of each handoff, then seek in both directions. */
function carry(): ITrial {
  const motion = carryMotion(2);
  const stage: AutoMovieKinematicsMotionPlaying.IProps = { motion, bodies: Int32Array.of(3) };
  const reads: AutoMovieKinematicsMotionPlaying.IRead[] = Array.from({ length: 64 }, (_, i) => ({
    second: i < 4 ? (i < 2 ? 1 : 2) : (i % 32) * 3 / 32,
    side: (i < 4 ? i % 2 === 0 : i < 32) ? "left" : "right",
    rates: true,
  }));
  return {
    stage: { ...stage, reads },
    run() {
      const reader = AutoMovieKinematicsMotionPlaying.prepare(stage);
      assert.ok(reader.success);
      return { answer: reads.map((one) => reader.value.read(one)), calls: {} };
    },
  };
}

/** Keep the cart's original way and put the first obstacle on it only for a hit. */
function drive(scene: Exclude<Scene, "carry">, counting: boolean): ITrial {
  const draft: IAutoMovieStaging = createDrive(scene.startsWith("named") ? [{
    type: "meeting", id: "away", during: spanOf(atMoment("begin"), atMoment("end")),
    a: { bodies: ["cart"] }, b: { bodies: ["box"] }, law: { type: "clear", margin: 0.02 },
  }] : []);
  const box: IAutoMovieStagingBody = draft.bodies[2]!;
  const count: number = scene.startsWith("cart") ? Number(scene.slice(4)) : 2;
  const boxes: IAutoMovieStagingBody[] = Array.from({ length: count - 1 }, (_, index) => ({
    ...box, id: index === 0 ? "box" : `box${index}`,
    start: {
      ...box.start!,
      place: { ...box.start!.place, position: { x: index === 0 && scene.endsWith("hit") ? 0 : 1 + index, y: 0, z: 2 } },
    },
  }));
  const stage: IAutoMovieStaging = {
    ...draft, bodies: [draft.bodies[0]!, ...boxes],
    clearance: scene.startsWith("shared") ? { margin: 0.02 } : null,
  };
  const timed: ITimed = withTimed(stage, (one) => one);
  const { passes } = timed;
  return {
    stage,
    run() {
      const heard: Parameters<IPasses["tell"]>[] = [];
      const calls = { checks: 0, solves: 0, clearances: 0, stretchLists: 0 };
      const report: IPasses = { ...passes, tell: (...args) => { heard.push(args); } };
      const trial: ITimed = counting ? {
        ...timed,
        steps: timed.steps.map((step) => ({
          ...step,
          get stretches() { ++calls.stretchLists; return step.stretches; },
        })),
        passes: {
          ...report,
          solvePose: (...args) => { ++calls.solves; return passes.solvePose(...args); },
          checkBase: (...args) => { ++calls.checks; return passes.checkBase(...args); },
          measureClearances: (...args) => { ++calls.clearances; return passes.measureClearances(...args); },
        },
      } : { ...timed, passes: report };
      const played = playSteps(trial, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
      assert.equal(played.type, "played");
      const { movement, checked, held, rounds, assumed, distances } = played;
      return {
        answer: { pieces: movement.pieces, violations: checked.violations, held, rounds, assumed, distances, heard },
        calls: counting ? calls : {},
      };
    },
  };
}
