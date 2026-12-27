import type { IAutoMovieRig, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { readStaged } from "../test/readStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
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

test("each attitude names the strongest place of its own body at the same moment", (): void => {
  const wish = (id: string, body: string, rank: number, turn: boolean, moment = "end"): IAutoMovieStagingGoal => ({
    id, type: "goal", rank, when: { type: "moment", at: atMoment(moment) },
    aim: { type: "frame", in: { type: "world" }, frame: onBody(body, "tip"),
      hold: turn ? { turnY: { type: "held", value: 10 } } : {} },
  });
  for (const reverse of [false, true]) {
    const places = [wish("weaker", "a", 20, false), wish("strongest", "a", 10, false), wish("other", "b", 1, false)];
    const read = readStaged({
      ...TRIAL_SETTING, id: "places", end: atMoment("end"),
      bodies: ["a", "b", "c"].map((id) => placeBody(id, drawChain(id, [{ length: 1 }]))),
      statements: [
        momentAt("begin", 0), momentAt("end", 1), ...(reverse ? places.reverse() : places),
        wish("turns", "a", 30, true), wish("alone", "c", 40, true), wish("earlier", "a", 50, true, "begin"),
      ],
    });
    acceptStaged(read);
    const conflicts = read.warnings?.filter(({ kind }) => kind === "conflict") ?? [];
    assert.deepEqual(conflicts.map(({ segments }) => segments), [["statements", 5, "aim", "hold"]]);
    assert.match(conflicts[0]!.reason, /"turns".*"strongest".*"a"/);
  }
});
