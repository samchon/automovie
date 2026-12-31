import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { foldPins } from "./foldPins";
import { movePose } from "./movePose";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

/** Two turns share a pivot, followed by equal bars and a one-sided bend. */
function pinned(bend: number, least: number, shared = false) {
  const degree = Math.PI / 180;
  const rig = drawChain("arm", [
    { length: 0 },
    { length: 1, freedom: { range: { least: -25, most: 25 } } },
    { length: 1, freedom: { range: { least, most: 150 }, rest: bend } },
  ]);
  const hold = {
    x: 0,
    y: AutoMovieGeometryMath.cos(30 * degree) + AutoMovieGeometryMath.cos((30 + bend) * degree),
    z: AutoMovieGeometryMath.sin(30 * degree) + AutoMovieGeometryMath.sin((30 + bend) * degree),
  };
  const stated = stateBodies({
    bodies: [{ rig, fixed: true }],
    statements: (shared ? ["pin", "other"] : ["pin"]).map((id) => wishFrame({ id, of: onBody("arm", "tip"), hold })),
  });
  const problem = stateProblem(askPose(stated, { costs: Float64Array.of(1, 3, 1) }));
  const start = readState(problem, movePose(problem, stated.pose, Float64Array.of(10 * degree, 20 * degree, 0)));
  return { problem, start };
}

test("an outer turn keeps a pin beyond a fixed shoulder and bears the weighted cost of the fold", () => {
  const { problem, start } = pinned(60, 0);
  const reduced = foldPins(problem, start, 4);
  assert.ok(reduced?.state);
  const answer = tryDirect(problem, start, 5);
  assert.ok(answer.state && answer.rounds === 1);
  // The pin forces a total turn of 30 degrees. The shoulder alone stops
  // at 25. Minimising a² + 3b² subject to a+b=30 gives a=3b.
  const expected = [22.5, 7.5, 60];
  for (const state of [answer.state, reduced.state]) {
    assert.ok(state.misses.every(({ most }) => most < 1e-6));
    assert.ok(state.ease.cost < start.ease.cost);
    state.pose.bodies[0]!.values.forEach((value, i) =>
      assert.ok(Math.abs(value - expected[i]!) <= 1e-8, String(value)));
    assert.deepEqual(state.findings, []);
  }
});

test("a straight chain, a choice of bends or a shared pin stays in the ranked solve", () => {
  for (const { problem, start } of [pinned(0, 0), pinned(60, -150), pinned(60, 0, true)]) {
    assert.equal(foldPins(problem, start, 4), null);
    const answer = tryDirect(problem, start, 5);
    assert.ok(answer.rounds <= 5);
    if (answer.state) assert.ok(answer.state.misses.every(({ most }) => most <= 1));
  }
});

test("two separate pins share the cost and the motion of the same trunk", () => {
  const original = drawChain("pair", [
    { length: 0 }, { length: 1 }, { length: 1, freedom: { range: { least: 0, most: 150 }, rest: 60 } },
  ]);
  const [trunk, a, b] = original.joints!;
  const [tip] = original.sites!;
  assert.ok(tip && tip.on.type === "link");
  const on = tip.on;
  const sides = [-1, 1];
  const rig = {
    ...original,
    links: [
      ...original.links.slice(0, 2),
      ...sides.flatMap((_, i) => [
        { ...original.links[2]!, id: "thigh" + i }, { ...original.links[3]!, id: "shin" + i },
      ]),
    ],
    joints: [
      trunk!,
      ...sides.flatMap((sign, i) => [
        { ...a!, id: "hip" + i, child: "thigh" + i, frame: {
          ...a!.frame, position: { x: sign * 0.2, y: 0, z: 0 },
        } },
        { ...b!, id: "knee" + i, parent: "thigh" + i, child: "shin" + i },
      ]),
    ],
    sites: sides.map((_, i) => ({ ...tip, id: "tip" + i, on: { ...on, id: "shin" + i } })),
  };
  const stated = stateBodies({
    bodies: [{ rig, fixed: true }],
    statements: sides.map((sign, i) => wishFrame({
      id: "pin" + i, of: onBody("pair", "tip" + i),
      hold: { x: sign * 0.2, y: Math.sqrt(3) / 2, z: 1.5 },
    })),
  });
  const problem = stateProblem(askPose(stated, { costs: Float64Array.of(1, 3, 1, 3, 1) }));
  const start = readState(problem, movePose(problem, stated.pose, Float64Array.from([10, 20, 0, 20, 0], AutoMovieGeometryMath.radians)));
  const folded = foldPins(problem, start, 4);
  assert.ok(folded?.state && folded.rounds === 1);
  const answer = tryDirect(problem, start, 5);
  assert.ok(answer.state && answer.rounds === folded.rounds);
  // Minimise a² + 6(30-a)², with the same outer turn a for both legs.
  const expected = [180 / 7, 30 / 7, 60, 30 / 7, 60];
  assert.deepEqual(answer.state.pose, folded.state.pose);
  answer.state.pose.bodies[0]!.values.forEach((value, i) =>
    assert.ok(Math.abs(value - expected[i]!) <= 1e-8, String(value)));
  assert.ok(answer.state.misses.every(({ most }) => most < 1e-6));
});
