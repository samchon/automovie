import type { IAutoMovieMotionHumanBody, IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { testAffordance } from "../../../../../test/src/support/motions/testAffordance";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { alongGrip } from "./alongGrip";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("alongGrip", () => {
  test("maps numeric shares in [0, 1] linearly across [-length/2, +length/2] and clamps nearest shoulder projection", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const phases = prepareAuthoredHumanPhaseSequence(context, {
      phases: [{ name: "grab", length: 1, fixed: true, event: false }],
    });
    const bar = testAffordance("bar", "handle", { x: 0, y: 1.2, z: 0.3 }, ID, {
      length: 0.8,
    });
    const frame = (): IAutoMovieRigidTransform => ({
      position: { x: 0, y: 1.2, z: 0.3 },
      rotation: ID,
    });
    const props = {
      phases,
      side: "left" as const,
      target: { type: "site" as const, entity: "rail", site: "bar" },
      start: "start" as const,
      time: "end" as const,
    };

    assert.ok(nclose(alongGrip(context, props, bar, frame, 0, 0), -0.4, 1e-12));
    assert.ok(nclose(alongGrip(context, props, bar, frame, 0, 0.5), 0, 1e-12));
    assert.ok(nclose(alongGrip(context, props, bar, frame, 0, 1), 0.4, 1e-12));

    // Left shoulder sits at +x > 0, so nearest point along +X bar is positive and clamped to <= 0.4.
    const nearest: number = alongGrip(context, props, bar, frame, 0, "nearest");
    assert.ok(nearest > 0 && nearest <= 0.4);
  });

  test("refuses a bar without positive length or a share outside [0, 1]", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const phases = prepareAuthoredHumanPhaseSequence(context, {
      phases: [{ name: "grab", length: 1, fixed: true, event: false }],
    });
    const frame = (): IAutoMovieRigidTransform => ({
      position: { x: 0, y: 1.2, z: 0.3 },
      rotation: ID,
    });
    const props = {
      phases,
      side: "right" as const,
      target: { type: "site" as const, entity: "rail", site: "bar" },
      start: "start" as const,
      time: "end" as const,
    };

    const pointSite = testAffordance("bar", "handle", { x: 0, y: 1.2, z: 0.3 });
    assert.throws(
      () => alongGrip(context, props, pointSite, frame, 0, 0.5),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "along",
    );

    const bar = testAffordance("bar", "handle", { x: 0, y: 1.2, z: 0.3 }, ID, {
      length: 0.6,
    });
    for (const share of [-0.01, 1.01])
      assert.throws(
        () => alongGrip(context, props, bar, frame, 0, share),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "along",
      );
  });
});
