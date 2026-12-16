import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRopeClimb,
  IAutoMovieMotionHumanRopeDescend,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanDefaults,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { ropeFixture } from "../test/motions/authoring/ropeFixture";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { testAffordance } from "../test/motions/testAffordance";
import { planRope } from "./planRope";

/**
 * Pin each rope crossing's publication on its own clock.
 *
 * Scenarios:
 *
 * 1. A level hanging traverse plays the fitted course's clock and yields no
 *    channel.
 * 2. A hand-over-hand climb reaches the floor, grip and lock stances in that
 *    order and yields no channel.
 * 3. A hand-over-hand descent under a slow speed bound spaces its last moves
 *    by two hand steps over the bound and yields no channel; a fast slide
 *    from the same hang on a resting rope declares no yields and keeps the
 *    slide's clock.
 */
describe("plan rope", () => {
  test("A level traverse plays the fitted course on its own clock and yields no channel", async () => {
    const body = await humanFixtureBody("m-average");
    const line: IAutoMovieVector3 = {
      x: 0,
      y: body.measure.shoulderHeight + body.measure.upperArm,
      z: body.measure.footLength,
    };
    const rope: IAutoMovieMotionHumanProp = {
      subject: "rope",
      fixed: true,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
      points: {},
      affordances: [testAffordance("line", "bar", line, undefined, { length: 3.8 })],
    };
    const params: IAutoMovieMotionHumanRopeTraverseRope = {
      kind: "traverse",
      style: "hang",
      rope: rope.subject,
      line: "line",
      along: 0.25,
    };
    const context = motionActionContext(body, params, { props: [rope] });
    const course = requireMotionValue(AutoMovieMotionHumanBase.prepareRopeTraverse(context, params));
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(planRope(context));
    assert.deepEqual(motion.yields, []);
    assert.equal(motion.decisive, undefined);
    assert.ok(nclose(motion.end, course.phases.end, 1e-9));
    assert.ok(nclose(time(motion, "grip"), course.phases.time("grip"), 1e-9));
  });

  test("A hand-over-hand climb reaches its floor, grip and lock stances in order and yields no channel", async () => {
    const { at, rope } = await ropeFixture();
    const params: IAutoMovieMotionHumanRopeClimb = {
      kind: "climb",
      rope: rope.subject,
      line: "line",
      rise: 0.04,
    };
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(planRope({ ...at, params }));
    assert.deepEqual(motion.yields, []);
    const floor: number = time(motion, "floor");
    const grip: number = time(motion, "grip");
    const lock: number = time(motion, "lock");
    assert.ok(0 < floor && floor < grip && grip < lock && lock < motion.end);
  });

  test("A hand-over-hand descent spaces its last moves by its speed bound and yields no channel; a styled one declares none", async () => {
    const { at, route, placed, continued, rope } = await ropeFixture();
    const hanging = continued(placed(at, route));
    const step: number = AutoMovieMotionHumanDefaults.number(hanging, { key: "rope.step" }).value *
      (hanging.body.measure.upperArm + hanging.body.measure.forearm);
    const beat: number = AutoMovieMotionHumanDefaults.number(hanging, { key: "rope.beat" }).value;
    // A bound slow enough that each move takes longer than a beat: a hand
    // passes the other by two steps no faster than the bound.
    const speed: number = step / beat / 2;
    const move: number = (2 * step) / speed;
    assert.ok(move > beat);
    const params: IAutoMovieMotionHumanRopeDescend = {
      kind: "descend",
      rope: rope.subject,
      line: "line",
      speed,
    };
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(planRope({ ...hanging, params }));
    assert.deepEqual(motion.yields, []);
    const names: string[] = motion.events.map(({ name }) => name);
    const index: number = names.indexOf("floorLeft");
    assert.ok(index > 0 && names[index + 1] === "floor");
    const [before, left, both] = [index - 1, index, index + 1].map((i: number): number => motion.events[i]!.time);
    assert.ok(nclose(left! - before!, move, 1e-9));
    assert.ok(nclose(both! - left!, move, 1e-9));
    // A styled descent binds no yields, so the published action declares
    // none and its law's descriptor decides. A fast slide needs the rope to
    // rest through the move, which a performance's prop binding reports and
    // a bare unit reader leaves undeclared.
    const slide = { style: "fastRope", speed: 0.4, distance: 0.06 } as const;
    const styled: IAutoMovieMotionHumanPrepared = requireMotionValue(planRope({
      ...hanging,
      prop: (name: string) => ({ ...hanging.prop(name), restsThrough: (): boolean => true }),
      params: { ...params, ...slide },
    }));
    assert.equal("yields" in styled, false);
    // The stop-to-stop quintic peaks at 15/8 of its mean rate, so the slide
    // lasts 15/8 of distance over speed.
    assert.ok(nclose(styled.end, (15 * slide.distance) / (8 * slide.speed), 1e-9));
  });
});

/** The published time of a named event. */
function time(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const event = motion.events.find((candidate) => candidate.name === name);
  assert.ok(event !== undefined, `no ${name} event`);
  return event.time;
}
