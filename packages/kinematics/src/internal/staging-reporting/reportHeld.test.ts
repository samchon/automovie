import type { IAutoMovieStagingAnswer } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collectHeld } from "../leg-solving/collectHeld";
import { createContext } from "../motion-measuring/createContext";
import { solvePose } from "../pose-solve/solvePose";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { writeBoom } from "../test/writeBoom";
import { reportHeld } from "./reportHeld";

test("a range proves only its own coordinate at its own second, with the proved lower bound", () => {
  const rig = drawChain("table", [1, 2].map((most) => ({
    length: 0, motion: { type: "axes", axes: [{
      id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: 0, most },
    }] },
  })));
  for (const reversed of [false, true]) {
    const values = [{ of: "joint-1", value: 3 }, { of: "joint-2", value: 1 }];
    if (reversed) values.reverse();
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [{
        id: "pair", type: "keys", body: "table", pace: { type: "eased", peak: 0.5 }, rank: 1,
        keys: [
          { at: atMoment("start"), values },
          { at: atMoment("last"), values: values.map(({ of }) => ({ of, value: 0 })) },
        ],
      }],
    });
    const props = askPose(stated);
    const solved = acceptStaged(solvePose(props));
    const statement = stated.numbers.get("pair")!;
    const knot = { second: 0, pose: solved.pose, parts: [solved], asked: [props.part] };
    const held = collectHeld([knot]);
    assert.deepEqual(held.map(({ part, remains }) => [part, remains]), [["joint-1", { value: 2, unit: "m" }]]);
    assert.deepEqual(collectHeld([{ ...knot, parts: [{ ...solved, stopped: "rounds" }] }]), []);
    const written = writeBoom(30);
    const context = { ...createContext(written, null), staging: stated.staging };
    const answer = (part: string, at: number, value: number): IAutoMovieStagingAnswer => ({
      part, interval: { start: at, end: at }, worst: at,
      outcome: { type: "nearest", remains: { value, unit: "m" }, against: [] },
    });
    const missed = [answer("joint-1", 0, 3), answer("joint-2", 0, 1), answer("joint-1", 0.5, 3)];
    const results = reportHeld({ context, held }, statement, [], missed);
    assert.deepEqual(results.map(({ outcome }) => outcome.type), ["impossible", "nearest", "nearest"]);
    const { outcome } = results[0]!;
    assert.ok(outcome.type === "impossible");
    assert.deepEqual(outcome.remains, { value: 2, unit: "m" });
    const together = collectHeld([{ ...knot, parts: [{
      ...solved, answers: solved.answers.map((row) => ({ ...row, together: true as const })),
    }] }]);
    assert.ok(reportHeld({ context, held: together }, statement, [], missed).every(({ outcome }) => outcome.type === "nearest"));
  }
});
