import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBowlingSlide,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanSportThrowBowlingSlide } from "../sports-vocabulary/humanSportThrowBowlingSlide";
import type { IBowlingSlideSchedule } from "./IBowlingSlideSchedule";
import { bowlingSlideSchedule } from "./bowlingSlideSchedule";

const SLIDE: IAutoMovieMotionHumanBowlingSlide.IParams = {
  start: 0.2,
  end: 0.8,
  duration: 1.2,
  distance: 0.25,
  hand: "right",
};

test("lands the trailing foot halfway through recovery on either delivery side", () => {
  const plan: IBowlingSlideSchedule = bowlingSlideSchedule(SLIDE, 0.75);
  const mirrored: IBowlingSlideSchedule = bowlingSlideSchedule(
    { ...SLIDE, hand: "left" },
    0.75,
  );
  assert.equal(plan.lead, "left");
  assert.equal(plan.trail, "right");
  assert.equal(mirrored.lead, "right");
  assert.equal(mirrored.trail, "left");
  assert.deepEqual(plan.events, [
    { name: "slideStarted", time: 0.2 },
    { name: "slideStopped", time: 0.8 },
    { name: "recoveryPlant", time: 1 },
  ]);
  const trailingPlant = plan.contacts.at(-1)!;
  assert.equal(trailingPlant.part, "rightFoot");
  assert.equal(trailingPlant.kind, "plant");
  assert.ok(Math.abs(trailingPlant.start * SLIDE.duration - 1) < 1e-12);
});

test("refuses time order before testing the walking-length reach", () => {
  assert.throws(
    () => bowlingSlideSchedule({ ...SLIDE, end: 0.1, distance: 0.4 }, 0.75),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "to",
  );
  assert.throws(
    () => bowlingSlideSchedule({ ...SLIDE, distance: 0.4 }, 0.75),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === "distance",
  );
});

test("prepares the actual named bowling slide through its recovery plant", async () => {
  const body = await humanFixtureBody("m-average");
  const plan: IAutoMovieMotionHumanActionPlan = humanSportThrowBowlingSlide.plan(
    motionActionContext(body, SLIDE),
  );
  assert.equal(plan.end, 1.2);
  assert.ok(
    plan.contacts.some(
      (contact) => contact.part === "leftFoot" && contact.kind === "bear",
    ),
  );
  assert.deepEqual(plan.events.map(({ name }) => name), [
    "slideStarted",
    "slideStopped",
    "recoveryPlant",
  ]);
  assert.ok(plan.posture(0.8).root.z > plan.posture(0.2).root.z);
});
