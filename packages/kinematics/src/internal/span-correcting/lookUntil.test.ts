import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playSteps } from "../leg-solving/playSteps";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { lookUntil } from "./lookUntil";

describe("What is corrected when a leg ends at a known cut", (): void => {
  const at = (second: number, body: number, root: boolean, ...coordinates: readonly number[]): Pick<IPosedTarget, "second" | "laid"> =>
    ({ second, laid: [{ body, root, coordinates: Int32Array.from(coordinates) }] });
  const until = (cut: number | null, ...targets: readonly Pick<IPosedTarget, "second" | "laid">[]): number =>
    lookUntil({ cut: cut === null ? null : 2, schedule: { seconds: Float64Array.of(0, 9, cut ?? 0), phases: [], missed: [] } }, targets);

  test("each freedom counts up to its second target from the cut on", (): void => {
    const row = [1, 2, 3, 4, 5].map((second) => at(second, 0, false, 0));
    assert.equal(until(null, ...row), Infinity);
    assert.equal(until(1.5, ...row), 3);
    assert.equal(until(2, ...row), 3, "a target at the cut is the first one");
    assert.equal(until(4.5, ...row), 5, "behind the last target nothing is on its way");
    assert.equal(until(6, ...row), 6, "what the cut ends itself is looked at up to there");
    assert.equal(until(1.5, ...row, at(6, 0, false, 1)), 6, "another joint is on its way to its own target");
    assert.equal(until(1.5, ...row, at(6, 0, true)), 6, "so is a root");
    assert.equal(until(1.5, ...row, at(6, 1, false, 0)), 6, "and another body");
  });

  test("a mass crossing the cut keeps its later posed supports within this step", () => {
    const clock = { cut: 2, schedule: { seconds: Float64Array.of(0, 2, 0.55), phases: [], missed: [] } };
    const poses = [0.4, 0.625, 0.85, 1.5, 1.8].map((second) => at(second, 1, true, 0));
    const mass = { body: 1, isLed: true, interval: { start: 0.4, end: 2 }, until: 1.5 };
    assert.equal(lookUntil(clock, poses, [mass]), 1.5);
    assert.equal(lookUntil(clock, poses.slice(0, 3), [mass]), 0.85);
    assert.equal(lookUntil(clock, poses, [{ ...mass, body: 2 }]), 0.85);
    assert.equal(lookUntil(clock, poses, [{ ...mass, isLed: false }]), 0.85);
    assert.equal(lookUntil(clock, poses, [{ ...mass, until: 0.55 }]), 0.85);
    assert.equal(lookUntil(clock, poses, [{ ...mass, interval: { start: 0.55, end: 2 } }]), 0.85);
    assert.equal(lookUntil(clock, poses, [{ body: 1, interval: mass.interval, isLed: true }]), 1.8);
  });

  test("a hold behind it is not corrected, and the way up to it stays", (): void => {
    /** Reach two places, and then hold a third one from 3 s on over a carriage that sets off at 4.25 s. */
    const drive = (isCut: boolean) => {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "carriage", end: atMoment("end"), tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.0005 },
        bodies: [placeBody("carriage", createReachRig("carriage", ["y", "y"], 0.5, 45), {
          place: TRIAL_ORIGIN,
          values: [{ of: "h0", axis: "turn", value: -45.573 }, { of: "h1", axis: "turn", value: 91.146 }],
        })],
        statements: [
          momentAt("start", 0), momentAt("cut", 0.5), momentAt("one", 1), momentAt("two", 2), momentAt("holds", 3), momentAt("off", 4.25), momentAt("end", 5),
          baseOf("drives", "carriage", spanOf(atMoment("start"), atMoment("end")), [], {
            root: {
              in: TRIAL_WORLD,
              keys: ([["start", 0], ["off", 0], ["end", 0.3]] as const).map(([at, x]) =>
                ({ at: atMoment(at), place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } })),
            },
          }),
          goalOnPlace("near", atMoment("one"), onBody("carriage", "tip"), { x: 0, y: 0, z: 0.6 }),
          goalOnPlace("far", atMoment("two"), onBody("carriage", "tip"), { x: 0, y: 0, z: 0.8 }),
          {
            type: "goal", id: "stays", when: spanOf(atMoment("holds"), atMoment("end")),
            aim: {
              type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.7 }), frame: onBody("carriage", "tip"),
              hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
            },
          },
        ],
      });
      // A hold asks the same at each second, so its solves have one name and one second. Only their order tells them apart.
      const works: ("look" | "solve")[] = [];
      const played = playSteps({
        ...timed,
        cut: isCut ? timed.schedule.seconds.indexOf(0.5) : null,
        passes: {
          ...timed.passes,
          solvePose: (unit, asked) => {
            works.push("solve");
            return timed.passes.solvePose(unit, asked);
          },
          checkBase: (unit, props) => {
            works.push("look");
            return timed.passes.checkBase(unit, props);
          },
        },
      }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
      assert.ok(played.type === "played");
      const looked: number = works.indexOf("look");
      assert.ok(looked >= 0, `the way is looked at: ${works}`);
      const [piece] = played.movement.pieces;
      return {
        works, corrections: works.slice(looked).filter((work) => work === "solve").length,
        way: [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((second) => piece!.coordinates.map((one) => one && evaluateStagedCurve(one, second))),
      };
    };
    const [whole, cut] = [drive(false), drive(true)];
    assert.ok(whole.corrections > 0, `without a cut the hold is corrected: ${whole.works}`);
    assert.equal(cut.corrections, 0, `${cut.works}`);
    assert.deepEqual(cut.way, whole.way);
  });
});
