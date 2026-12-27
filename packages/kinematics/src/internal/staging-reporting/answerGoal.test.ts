import type { IAutoMovieResolvedMass, IAutoMovieStagingLoad } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";

function answers(played: playStated.IPlayed, masses: readonly IAutoMovieResolvedMass[]) {
  const { staging, schedule, motion } = played;
  const report = acceptStaged(AutoMovieKinematicsStagingReporting.report({
    staging, schedule, motion, laid: null, masses, held: [], rounds: [], untested: [], assumed: [],
  }));
  return report.statements[played.numberOf("aim")]!.answers;
}

test("a turn counts from the start of the complete free interval", () => {
  for (const sign of [1, -1]) {
    const rig = drawChain("rotor", [{
      length: 1, direction: { x: 0, y: 0, z: 1 }, freedom: { range: { least: -1080, most: 1080 } },
    }]);
    const played = playStated({
      end: 2,
      bodies: [{ id: "rotor", rig, values: { "joint-1": [0, sign * 360] } }],
      statements: [{
        type: "goal", id: "aim", when: { type: "moment", at: atMoment("last") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("rotor", "link-1"),
          turns: { axis: { x: 0, y: 0, z: 1 }, count: sign },
        },
      }],
    });
    const free = (start: number, end: number): IAutoMovieResolvedMass => ({
      phase: 0, bodies: Int32Array.of(0), interval: { start, end }, mass: 1, load: null,
      centre: played.motion.curves[0]!,
    });
    const count = (...masses: IAutoMovieResolvedMass[]) =>
      answers(played, masses).find(({ part }) => part === "turns")!;
    assert.equal(count().outcome.type, "untested");
    assert.equal(count(free(0, 1)).outcome.type, "untested");
    const one = count(free(1, 2));
    assert.equal(one.outcome.type, "met");
    assert.equal(one.outcome.by, "samples");
    assert.equal(one.outcome.remains.value, 0);
    const both = count(free(0, 1), free(1, 2));
    assert.equal(both.outcome.type, "nearest");
    assert.equal(both.outcome.remains.unit, "deg");
    assert.ok(Math.abs(both.outcome.remains.value - sign * 180) <= 1e-8);
    assert.equal(both.worst, 2);
  }
});

test("a stated normal force or share does not supply a load tolerance", () => {
  const loads: readonly IAutoMovieStagingLoad[] = [{ type: "force", normal: 10 }, { type: "share", share: 1 }];
  for (const load of loads) {
    const played = playStated({
      end: 1,
      bodies: [{ id: "bar", rig: drawChain("bar", [{ length: 0.5 }]) }],
      statements: [{
        type: "relation", id: "aim", meet: "frames", load,
        during: spanOf(atMoment("start"), atMoment("last")),
        a: TRIAL_WORLD, b: onBody("bar"),
      }],
    });
    const normal = answers(played, []).find(({ part }) => part === "normal")!;
    assert.deepEqual(normal.outcome, { type: "untested", missing: "tolerance of the load" });
    assert.equal(normal.worst, null);
  }
});
