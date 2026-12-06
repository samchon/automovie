import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Verify authored knee landings and the native descent measure.
 *
 * Scenarios:
 * 1. A left-leading half kneel touches at 1.25 s and holds through settling.
 * 2. A right-leading two-knee descent touches in order at 1.25 and 2.1 s.
 * 3. A second knee needs a distinct landing. Unsupported floor hands refuse.
 */
export async function test_motions_authoring_base_kneel(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    settled: true,
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1.25, fixed: true, event: false },
      { name: "first", length: 0.85, fixed: true, event: false },
      { name: "last", length: 0.5, fixed: true, event: false },
    ],
  });
  const times = { contact: "first", settled: "last" } as const;
  for (const knees of ["one", "both"] as const) {
    const lead = knees === "one" ? "left" : "right";
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.kneelDown(context, {
        phases,
        times,
        knees,
        lead,
      }),
      parts: [],
    });
    assert.equal(motion.ends?.kind, "kneeling");
    assert.equal(
      motion.events.find(({ name }) => name === "kneeContact")?.time,
      1.25,
    );
    const bearing: readonly IAutoMovieMotionHumanPreparedContact[] =
      motion.contacts.filter(
        ({ part, kind }) => kind === "bear" && part.endsWith("LowerLeg"),
      );
    contact(`${lead}LowerLeg`, 1.25);
    if (knees === "both") {
      assert.ok(
        nclose(
          motion.events.find(({ name }) => name === "secondKnee")!.time,
          2.1,
        ),
      );
      contact("leftLowerLeg", 2.1);
    } else {
      assert.ok(bearing.every(({ part }) => part === "leftLowerLeg"));
      assert.ok(motion.events.every(({ name }) => name !== "secondKnee"));
    }

    function contact(part: "leftLowerLeg" | "rightLowerLeg", time: number): void {
      const window = bearing.find((item) => item.part === part);
      assert.ok(window?.material);
      assert.ok(nclose(window.start * motion.end, time));
      assert.equal(window.end, 1);
      assert.equal(window.support.kind, "ground");
      assert.ok(
        Math.abs(window.material.clearance) <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
  }

  const one: IAutoMovieMotionHumanBase.IKneelMeasure =
    AutoMovieMotionHumanBase.measureKneel(context, { knees: "one" });
  const both: IAutoMovieMotionHumanBase.IKneelMeasure =
    AutoMovieMotionHumanBase.measureKneel(context, { knees: "both" });
  assert.ok(one.descent > 0 && both.descent > one.descent);
  assert.ok(nclose(both.descent * both.contact, one.descent));
  assert.equal(one.contact, 1);
  assert.equal(both.second, 1);

  const blocked = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.kneelDown(context, {
      phases,
      times: { ...times, settled: "first" },
      knees: "both",
    }),
  );
  assert.equal(blocked?.kind, "parameter");
  assert.equal(blocked?.axis, "times");
  const floor = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.kneelDown(context, {
      phases,
      times,
      knees: "one",
      hands: "floor",
    }),
  );
  assert.equal(floor?.kind, "affordance");
  assert.equal(floor?.axis, "hands");
}
