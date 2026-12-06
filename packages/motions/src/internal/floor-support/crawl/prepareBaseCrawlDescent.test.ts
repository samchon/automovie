import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPhases } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseCrawlDescent } from "./prepareBaseCrawlDescent";

describe("prepareBaseCrawlDescent", () => {
  async function setup(toPalms: number, settle: number, base: "standing" | "crouched" = "standing") {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {}, { seed: "crawl-descent", base: { kind: base } });
    const phases: IAutoMovieMotionHumanPhases<"start" | "lower" | "palms" | "down" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "lower", length: toPalms, fixed: true, event: false },
          { name: "palms", length: settle, fixed: true },
          { name: "down", length: 0, fixed: true },
        ],
      });
    return { context, phases };
  }
  function refusal(error: unknown, kind: string, axis: string): boolean {
    return error instanceof AutoMovieMotionHumanRefusal && error.kind === kind && error.axis === axis;
  }

  test("admits a palm landing strictly inside the descent", async () => {
    const { context, phases } = await setup(0.5, 0.75);
    assert.doesNotThrow(() => prepareBaseCrawlDescent(context, { phases, start: "lower", palms: "palms", end: "down" }));
  });

  test("refuses a palm landing at the descent's start or end", async () => {
    for (const [toPalms, settle] of [[0, 0.75], [0.5, 0]] as const) {
      const { context, phases } = await setup(toPalms, settle);
      assert.throws(
        () => prepareBaseCrawlDescent(context, { phases, start: "lower", palms: "palms", end: "down" }),
        (error: unknown): boolean => refusal(error, "parameter", "palms"),
        `${toPalms}, ${settle}`,
      );
    }
  });

  test("refuses a prone landing, which this descent cannot reach", async () => {
    const { context, phases } = await setup(0.5, 0.75);
    assert.throws(
      () => prepareBaseCrawlDescent(context, { phases, start: "lower", palms: "palms", end: "down", posture: "prone" }),
      (error: unknown): boolean => refusal(error, "affordance", "posture"),
    );
  });

  test("refuses to start from anything but standing", async () => {
    const { context, phases } = await setup(0.5, 0.75, "crouched");
    assert.throws(
      () => prepareBaseCrawlDescent(context, { phases, start: "lower", palms: "palms", end: "down" }),
      (error: unknown): boolean => refusal(error, "base", "base"),
    );
  });
});
