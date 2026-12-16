import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { planHumanVocalize } from "./planHumanVocalize";

/**
 * The documented stage timing: a scream opens over 0.125 s and holds 0.875 s,
 * a shout rises over 0.25 s and holds 0.375 s, and both return over 0.375 s.
 */
describe("planHumanVocalize", () => {
  for (const [kind, rise, hold] of [
    ["scream", 0.125, 0.875],
    ["shout", 0.25, 0.375],
  ] as const)
    test(`voices a ${kind} after its rise and opens its recovery cuts after its hold`, async () => {
      const plan: IAutoMovieMotionHumanPrepared = await vocalize({ kind });
      assert.equal(plan.decisive, "voice");
      assert.ok(nclose(time(plan, "voice"), rise));
      assert.ok(nclose(time(plan, "recover"), rise + hold));
      assert.ok(nclose(plan.end, rise + hold + 0.375));
      assert.deepEqual(plan.interrupts.any?.map(({ window }) => window), [
        { start: "recover", end: 1 },
      ]);
    });

  test("holds an authored dwell in place of the kind's own", async () => {
    const plan: IAutoMovieMotionHumanPrepared = await vocalize({ kind: "shout", hold: 1 });
    assert.ok(nclose(time(plan, "recover") - time(plan, "voice"), 1));
  });

  test("refuses a negative dwell and admits a zero one", async () => {
    assert.ok(nclose((await vocalize({ kind: "shout", hold: 0 })).end, 0.25 + 0.375));
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(planHumanVocalize(motionActionContext(body, { kind: "shout", hold: -0.1 })));
    assert.equal(refusal.kind, "parameter");
  });

  test("reads the vocal kind before the live dwell and stops before entry on timing refusal", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const reads: string[] = [];
    let hold: number = 0.5;
    const params: AutoMovieMotionHumanExpression.IVocalize = {
      get kind(): "shout" {
        reads.push("kind");
        hold = -1;
        return "shout";
      },
      get hold(): number {
        reads.push("hold");
        return hold;
      },
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IVocalize> = {
      ...motionActionContext(body, params),
      get carrier(): never {
        throw new Error("No supporting part is needed after a timing refusal.");
      },
    };
    const result: ReturnType<typeof planHumanVocalize> = planHumanVocalize(context);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.axis, "phases[1].length");
    assert.deepEqual(reads, ["kind", "hold"]);
  });
});

async function vocalize(
  params: AutoMovieMotionHumanExpression.IVocalize,
): Promise<IAutoMovieMotionHumanPrepared> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return requireMotionValue(planHumanVocalize(motionActionContext(body, params)));
}

function time(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const event: { time: number } | undefined = plan.events.find(
    (item): boolean => item.name === name,
  );
  assert.ok(event, name);
  return event.time;
}
