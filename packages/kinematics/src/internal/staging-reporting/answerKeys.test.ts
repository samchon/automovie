import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { askKeys } from "../statement-measuring/askKeys";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";

function report(played: playStated.IPlayed) {
  const { staging, schedule, motion } = played;
  const result = acceptStaged(AutoMovieKinematicsStagingReporting.report({
    staging, schedule, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
  }));
  return result.statements[played.numberOf("poses")]!.answers;
}

test("two held slides at three instants retain all six explicit zero rate findings", () => {
  const chain = drawChain("rails", [1, 2].map(() => ({
    length: 0.1,
    motion: { type: "axes" as const, axes: [{
      id: "along", motion: "slide" as const, direction: { x: 0, y: 1, z: 0 },
      range: { least: -1, most: 1 }, rest: 0,
    }] },
  })));
  const names = ["lower", "upper"];
  const rig = { ...chain, joints: chain.joints!.map((joint, i) => ({ ...joint, id: names[i]! })) };
  const played = playStated({
    end: 2, instants: { middle: 1 },
    bodies: [{ id: "rails", rig, values: { lower: 0.1, upper: -0.1 } }],
    statements: [{
      type: "keys", id: "poses", body: "rails", pace: { type: "keyed" },
      keys: ["start", "middle", "last"].map((id) => ({
        at: atMoment(id), values: names.map((of, i) => ({ of, value: i === 0 ? 0.1 : -0.1, rate: 0 })),
      })),
    }],
  });
  const answers = report(played);
  assert.deepEqual(answers.map(({ interval, part, outcome }) => [interval.start, part, outcome.type]),
    [0, 1, 2].flatMap((second) => names.flatMap((name) => [
      [second, name, "met"], [second, name + ".rate", "untested"],
    ])));
  for (const answer of answers.filter(({ part }) => part?.endsWith(".rate")))
    assert.deepEqual(answer.outcome, { type: "untested", missing: "tolerance of the coordinate rate" });
});

test("a coincident key replaces only its own value and rate in the report", () => {
  for (const pace of [{ type: "keyed" }, { type: "eased", peak: 0.5 }] as const)
    for (const reverse of [false, true]) {
      const values = [{ of: "h0", value: 3, rate: 0 }, { of: "h1", value: 4 }];
      if (reverse) values.reverse();
      const played = playStated({
        end: 2, instants: { middle: 1 },
        bodies: [{ id: "arm", rig: createReachRig("arm", ["x", "y"], 1, 0), values: { h0: [2, 1], h1: 4 } }],
        statements: [{
          type: "keys", id: "poses", body: "arm", pace,
          keys: [
            { at: atMoment("start"), values: [{ of: "h1", value: 2, rate: 1 }] },
            { at: atMoment("middle"), values },
            { at: atMoment("last"), values: [{ of: "h1", value: 4 }] },
          ],
        }],
      });
      const row = played.staging.statements[played.numberOf("poses")]!;
      assert.ok(row.statement.type === "keys");
      played.schedule.seconds[row.moments[0]!] = 1;
      const wanted = askKeys(row, row.statement, played.schedule.seconds, 1, "left");
      assert.deepEqual(wanted.map(({ asked }) => asked.least), [4, 3]);
      const answers = report(played);
      const at = answers.filter(({ interval }) => interval.start === 1);
      const pair = [["h0", "met"], ["h0.rate", "untested"]];
      const other = [["h1", "met"]];
      assert.deepEqual(at.map(({ part, outcome }) => [part, outcome.type]),
        reverse ? [...other, ...pair] : [...pair, ...other]);
      assert.deepEqual(answers.filter(({ interval }) => interval.start === 2).map(({ part }) => part), ["h1"]);
    }
});

test("a slide key has a length tolerance and no implicit speed tolerance", () => {
  const rig = drawChain("rail", [{
    length: 0.25,
    motion: { type: "axes", axes: [{
      id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -1, most: 1 }, rest: 0,
    }] },
  }]);
  const played = playStated({
    end: 1, bodies: [{ id: "rail", rig, values: { "joint-1": [0, 0.25] } }],
    statements: [{
      type: "keys", id: "poses", body: "rail", pace: { type: "keyed" },
      keys: [
        { at: atMoment("start"), values: [{ of: "joint-1", value: 0 }] },
        { at: atMoment("last"), values: [{ of: "joint-1", axis: "along", value: 0.25, rate: 0.5 }] },
      ],
    }],
  });
  const answers = report(played);
  assert.deepEqual(answers.map(({ part, outcome }) => [part, outcome.type]), [
    ["joint-1", "met"], ["joint-1", "met"], ["joint-1.rate", "untested"],
  ]);
  assert.equal(answers[2]!.worst, null);
  assert.deepEqual(answers[2]!.interval, { start: 1, end: 1 });
});
