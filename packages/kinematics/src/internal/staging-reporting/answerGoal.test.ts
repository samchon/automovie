import type { IAutoMovieResolvedMass, IAutoMovieStagingLoad } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { createContext } from "../motion-measuring/createContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { answerGoal } from "./answerGoal";

test.each([4, 8])("each of %i frame goals reads the same instant just once across its six directions", (count) => {
  const axis = { x: 0, y: 0, z: 1 };
  const rig = drawChain("joint", [{ length: 1, direction: axis, freedom: { range: { least: -180, most: 180 } } }]);
  const played = playStated({
    end: 2,
    bodies: [{ id: "joint", rig, values: { "joint-1": [0, 90] } }],
    statements: Array.from({ length: count }, (_, i) => ({
      type: "goal" as const, id: "aim" + i, when: { type: "moment" as const, at: atMoment("last") },
      aim: { type: "frame" as const, in: TRIAL_WORLD, frame: onBody("joint", "link-1") },
    })),
  });
  const context = createContext(played, null);
  const select = context.selectBodies!;
  let samples = 0;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: played.staging }));
  for (let i = 0; i < count; ++i) {
    const answers = answerGoal({
      context: { ...context, selectBodies: (...args) => {
        const read = select(...args);
        return (...request) => { ++samples; return read(...request); };
      } },
      reads, masses: [], held: [], wanted: [],
    }, played.numberOf("aim" + i));
    assert.equal(answers.length, 6);
    assert.ok(answers.some(({ outcome }) => outcome.type === "nearest"));
    assert.ok(answers.some(({ outcome }) => outcome.type === "met"));
  }
  assert.equal(samples, count);
});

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

test("an earlier full turn changes a point verdict at the same final pose and rate", (): void => {
  const axis = { x: 0, y: 0, z: 1 };
  const rig = drawChain("drum", [{
    length: 1, direction: axis, freedom: { range: { least: -720, most: 720 } },
  }]);
  const basis = playStated({
    end: 2,
    bodies: [{ id: "drum", rig, values: { "joint-1": [0, 0, 0, 0] } }],
    statements: [{
      type: "goal", id: "aim", when: { type: "moment", at: atMoment("last") },
      aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("drum", "link-1"), turns: { axis, count: 1 } },
    }],
  });
  const { motion, staging, schedule } = basis;
  const index: number = motion.bodies[0]!.coordinates[0]!;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const masses: readonly IAutoMovieResolvedMass[] = [{
    phase: 0, bodies: Int32Array.of(0), interval: motion.interval, mass: 1, load: null, centre: motion.curves[0]!,
  }];
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  for (const spin of [true, false, true]) {
    // Both paths rest at 360 degrees from one second on.
    const curves = motion.curves.map((curve, number) => number === index ? {
      ...curve, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(...(spin ? [0, 0, 1080, -720] : [360, 0, 0, 0]), 360, 0, 0, 0),
    } : curve);
    const played = { ...basis, motion: { ...motion, curves } };
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      staging, schedule, reads, masses, interval: motion.interval,
      pieces: viewPieces(staging, played.motion), last: null, wanted: [], clearances: [],
    };
    const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...props, last }));
    assert.deepEqual(checked, acceptStaged(AutoMovieKinematicsBaseChecking.check(props)));
    const misses = checked.violations.filter(({ statement }) => statement === basis.numberOf("aim"));
    assert.deepEqual(misses.map(({ interval, worst, remains }) => ({ interval, worst, remains })), spin ? [] : [{
      interval: { start: 2, end: 2 }, worst: 2, remains: { unit: "deg", value: -180 },
    }]);
    const report = answers(played, masses).find(({ part }) => part === "turns")!;
    assert.equal(report.outcome.type, spin ? "met" : "nearest");
    assert.ok(report.outcome.type === "met" || report.outcome.type === "nearest");
    assert.deepEqual(report.outcome.remains, { unit: "deg", value: spin ? 0 : -180 });
    assert.equal(report.worst, 2);
    last = { ...props, checked };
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
