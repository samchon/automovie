import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import type { IStrideSportBallThrow } from "./IStrideSportBallThrow";
import { prepareStrideSportBallThrow } from "./prepareStrideSportBallThrow";

test("a stride delivery keeps its fresh release cut and retains the planted stride on a refused reach", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: NonNullable<
    Extract<ReturnType<typeof AutoMovieArchetypeSphericalBall.create>, { success: true }>["value"]
  > = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ id: "ball", kind: "tennis" }));
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    shapes: model.shapes(),
    body: model.body,
  };
  const options: motionActionContext.IOptions = {
    seed: "stride-throw",
    holds: { right: "ball" },
    carried: { right: { position: { x: 0, y: 0, z: 0.04 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    props: [ball],
  };
  const params: IStrideSportBallThrow = {
    side: "right", ball: "ball", stride: 0.28, target: { x: 0, y: 1.4, z: 4 }, speed: 12,
  };
  const [first, second]: IAutoMovieMotionHumanPrepared[] = [0, 1].map(
    (): IAutoMovieMotionHumanPrepared =>
      requireMotionValue(prepareStrideSportBallThrow(motionActionContext(body, params, options))),
  );
  for (const plan of [first!, second!]) {
    assert.equal(plan.decisive, "release");
    assert.deepEqual(plan.interrupts.any?.map(({ window, kind, entry }: IAutoMovieMotionHumanInterruptRow): [
      IAutoMovieMotionHumanInterruptRow.IWindow,
      IAutoMovieMotionHumanInterruptRow["kind"],
      IAutoMovieMotionHumanInterruptRow["entry"],
    ] => [window, kind, entry]), [
      [{ start: "release", end: 1 }, "inertialize", 0],
    ]);
    assert.deepEqual(plan.launches.map(({ prop }: IAutoMovieMotionPropLaunch): string => prop), ["ball"]);
  }
  // Each occurrence authors its own table.
  assert.notEqual(first!.interrupts, second!.interrupts);

  const missed: ReturnType<typeof prepareStrideSportBallThrow> = prepareStrideSportBallThrow(
    // Above the vertical apex speed^2 / 2g even from a stature and a half,
    // so no launch at the stated speed reaches it.
    motionActionContext(body, {
      ...params,
      target: { x: 0, y: 1.5 * body.measure.stature + params.speed ** 2 / (2 * 9.81), z: 1.5 },
    }, options),
  );
  assert.ok(!missed.success && missed.value !== null);
  assert.deepEqual([readMotionFinding(missed).kind, readMotionFinding(missed).axis], ["reach", "target"]);
  assert.deepEqual(missed.value.interrupts, {});
  assert.equal(missed.value.decisive, undefined);
  assert.ok(missed.value.contacts.some(({ kind, part }: IAutoMovieMotionHumanPreparedContact): boolean => kind === "plant" && part === "leftFoot"));
});
