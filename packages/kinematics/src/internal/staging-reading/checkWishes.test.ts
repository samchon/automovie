import type { IAutoMovieRig, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";

test("unlike approaches to a channel return both wishes and identify the conflict without a link", (): void => {
  const rig: IAutoMovieRig = {
    ...createRowRig("lamp", ["aim"]),
    channels: [{ id: "glow", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
  };
  const wish = (id: string, from: string, of: string = "glow", rank: number = 100): IAutoMovieStagingGoal => ({
    type: "goal", id, rank, when: { type: "moment", at: atMoment("end") },
    approach: { from: atMoment(from) },
    aim: {
      type: "measure", measure: { type: "coordinate", coordinate: { body: "lamp", of } },
      within: { least: 0.5, most: 0.5 },
    },
  });
  const read = (first: IAutoMovieStagingGoal, second: IAutoMovieStagingGoal) => readDeclaration({
    passes: bindPasses(), rig: () => assert.fail("the rig is in place"),
    staging: {
      ...TRIAL_SETTING, id: "fade", end: atMoment("end"), bodies: [placeBody("lamp", rig, {}, true)],
      statements: [momentAt("start", 0), momentAt("middle", 0.5), momentAt("end", 1), first, second],
    },
  });
  const early = wish("early", "start");
  const late = wish("late", "middle");
  assert.ok(read(early, wish("also", "start")).success);
  assert.ok(read(early, wish("also", "middle", "aim")).success);
  assert.ok(read(early, wish("also", "middle", "glow", 20)).success);
  for (const [first, second] of [[early, late], [late, early]] as const) {
    const result = read(first, second);
    assert.equal(result.success, false);
    assert.ok(result.value);
    assert.deepEqual(result.value.staging.statements.slice(-2).map(({ statement }) => statement.id), [first.id, second.id]);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["conflict", ["statements", 4, "approach"]]]);
    assert.match(result.errors[0]!.reason, /glow/);
  }
});
