import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { humanSportThrowAu } from "../sports-vocabulary/humanSportThrowAu";
import { humanSportThrowCartwheelLeft } from "../sports-vocabulary/humanSportThrowCartwheelLeft";
import { humanSportThrowCartwheelRight } from "../sports-vocabulary/humanSportThrowCartwheelRight";

test("keeps the named cartwheel and capoeira rows in the cartwheel family", () => {
  for (const [law, name, to] of [
    [humanSportThrowCartwheelLeft, "cartwheelLeft", "left"],
    [humanSportThrowCartwheelRight, "cartwheelRight", "right"],
    [humanSportThrowAu, "au", "left"],
  ] as const) {
    assert.equal(law.family, "cartwheel");
    assert.equal(law.name, name);
    assert.deepEqual(law.resolve?.({ to: "other" }), { to });
    assert.ok(law.interrupts.stand?.length);
    assert.ok(law.interrupts.walk?.length);
  }
});

test("prepares the actual left cartwheel row through the hand and foot contacts", async () => {
  const law = humanSportThrowCartwheelLeft;
  const params: object = law.resolve?.({}) ?? {};
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(
    motionActionContext(await humanFixtureBody("m-average"), params),
  );
  assert.equal(plan.end, 1.6);
  assert.equal(plan.contact, "inverted");
  assert.deepEqual(
    plan.events.map(({ name }) => name),
    ["handsDown", "inverted", "feetDown", "relax"],
  );
  assert.ok(plan.events[0]!.time < plan.events[1]!.time);
  assert.ok(plan.events[1]!.time <= plan.events[2]!.time);
  assert.equal(plan.posture(plan.end).roll, 0);
});
