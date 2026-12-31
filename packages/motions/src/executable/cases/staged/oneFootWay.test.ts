import assert from "node:assert/strict";
import { test } from "vitest";

import { assertEventOrder } from "../../../internal/test/staging/assertEventOrder";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationWindow } from "../../../internal/test/staging/assertRelationWindow";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { oneFootWay } from "./oneFootWay";

useStageCompiler();

// The kick and the thigh trap share the same one-foot course but load it at different times.
test.each([
  { size: "f-small", still: 0.3, leave: 0.7, returns: 1.5, land: 1.9, stand: 2.3 },
  { size: "m-tall", still: 0.1, leave: 0.5, returns: 1.3, land: 1.7, stand: 2.1 },
] as const)("the football course releases and recovers the right foot after $still s of standing", ({
  size, still, leave, returns, land, stand,
}) => {
  const course = oneFootWay({ side: "right", lasts: 0.8, ...(still === 0.3 ? {} : { still, loads: 0.4 }) });
  const played = playActs({ seconds: 3, bodies: [placeAthlete("a", size, "feet")], statements: [course] });
  const beats = [
    ["begin", 0], ["still", still], ["loads", leave], ["returns", returns], ["lands", land], ["stands", stand],
  ] as const;
  assertEventOrder(played, beats.map(([name]) => "goes/" + name));
  for (const [name, second] of beats)
    assertNear(played.second("goes/" + name), second, name, 1e-9);
  assertNear(played.second("goes/end"), stand, "end", 1e-9);
  const balance = played.report.statements.find(({ statement }) => statement.path.join("/") === "goes/way/balance0");
  assert.ok(balance?.wish && balance.answers.length > 0);
  for (const { interval, outcome } of balance.answers) {
    assert.deepEqual(interval, { start: 0, end: 3 });
    assert.equal(outcome.type, "met");
  }
  for (const [index, part] of ["Heel", "ToePads"].entries()) {
    assertRelationWindow(played, "goes/way/touch" + index, 0, leave);
    assertRelationWindow(played, "goes/way/touch" + (index + 2), land, 3);
    assertRelationWindow(played, "goes/way/touch" + (index + 4), 0, 3);
    for (const foot of ["left" + part, "right" + part]) {
      const mark = played.frame("a", foot, 0).position;
      for (const second of [still, leave, returns, land, stand, 3]) {
        if (foot === "right" + part && second === returns) continue;
        const pose = played.frame("a", foot, second, second === 3 || second === leave ? "left" : "right");
        assertNear(distanceOf(pose.position, mark), 0, foot + " at " + second, 0.001);
      }
    }
  }
});
