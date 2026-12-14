import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

describe("prepareGestureChestArcArms", () => {
  test("clap, rubHands, and palmsTogether pass display audits across rigs", async () => {
    for (const rigName of ["f-small", "m-average", "m-large"] as const) {
      const body = await humanFixtureBody(rigName);
      for (const kind of ["clap", "rubHands", "palmsTogether"] as const) {
        const performanceTake: AutoMovieMotionHumanPerformance =
          new AutoMovieMotionHumanPerformance({
            seed: `chest-arc-${rigName}-${kind}`,
            performers: [
              {
                subject: "a",
                body,
                at: { x: 0, y: 0, z: 0 },
                yaw: 0,
                proficiency: { type: "level", level: "trained" },
              },
            ],
            composition: AutoMovieMotionHumanChain.subject("a")
              .play({
                name: "stand",
                template: AutoMovieMotionHumanEveryday.stand,
                params: { hold: 0.5 },
              })
              .play({
                name: "gesture",
                template: AutoMovieMotionHumanEveryday.gesture,
                params: { kind },
              }).node,
          });
        for (const rate of [12, 24, 48] as const) {
          const report = AutoMovieMotionHumanVerdicts.read(
            performanceTake,
            rate,
          );
          assert.deepEqual(
            report.findings,
            [],
            `${rigName} ${kind} @${rate}Hz: ${JSON.stringify(report.findings)}`,
          );
        }
      }
    }
  });
});
