import assert from "node:assert/strict";
import { test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { askFrames } from "./askFrames";
import { prepareFrameQuestions } from "./prepareFrameQuestions";

for (const count of [8, 16]) {
  test(`explicit frame ranks need no rescan across ${count} wishes`, () => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "approach", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0))],
      statements: [momentAt("begin", 0), momentAt("end", 1),
        ...Array.from({ length: count }, (_, i) =>
          goalOnPlace("mark" + i, atMoment("end"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 })),
      ],
    });
    let reads = 0;
    const statements = timed.staging.statements.map((one) => ({
      ...one, get rank() { ++reads; return one.rank; },
    }));
    const input = { ...timed, staging: { ...timed.staging, statements } };
    const [within, frame] = statements[2]!.frames;
    const question = { statement: 2, in: within!, frame: frame!, hold: {}, rank: 19 };
    const ask = prepareFrameQuestions(input);
    const at = askFrames(input, 0.5, [question]);
    assert.equal(at.staging.statements.at(-1)!.rank, 19);
    assert.equal(at.schedule.seconds.at(-1), 0.5);
    assert.equal(reads, 0);
    const last = ask(0.625, [question, { ...question, rank: null }]);
    assert.equal(last.staging.statements.at(-1)!.rank, 1 + Math.max(19,
      ...timed.staging.statements.map(({ rank }) => rank ?? 0)));
    for (let i = 1; i <= count; ++i) {
      const second = i / (count + 1);
      const pose = ask(second, [{ ...question, rank: null }]);
      assert.equal(pose.schedule.seconds.at(-1), second);
    }
    assert.equal(reads, statements.length);
    assert.equal(at.schedule.seconds.at(-1), 0.5);
    assert.equal(timed.staging.statements.length, count + 2);
  });
}
