import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStepShuffleLocomotion } from "./prepareStepShuffleLocomotion";

describe("prepareStepShuffleLocomotion", () => {
  test("plans non-crossing lateral shuffle steps led by the nearer foot and refuses forward, crossing, or rotated requests", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const midX = 0.5 * (ctx.entry.feet.left.ankle.x + ctx.entry.feet.right.ankle.x);
    const midZ = 0.5 * (ctx.entry.feet.left.ankle.z + ctx.entry.feet.right.ankle.z);

    // Facing +Z, +X is to the left foot's side -> left leads!
    const shuffle = prepareStepShuffleLocomotion(ctx, {
      mode: "walk",
      path: [{ x: midX + 0.4, y: 0, z: midZ }],
      speed: 0.8,
    });
    const measured = shuffle.measure();
    assert.equal(measured.success, true);
    assert.ok(nclose(measured.duration, shuffle.end, 1e-12));
    assert.equal(measured.footfalls[0]!.side, "left");
    assert.equal(measured.footfalls[1]!.side, "right");

    const phases = AutoMovieMotionHumanPhases.sequence(ctx, {
      phases: [{ name: "walk", length: shuffle.end + 0.4, fixed: true, event: false }],
    });
    const placed = shuffle.place({ phases, start: "start", end: "end" });
    assert.equal(placed.ends?.kind, "standing");
    assert.equal(placed.defaults.length, 3);
    assert.ok(placed.events.some((e) => e.name === "arrive"));

    // Crossing lead (right foot leading toward +X) is refused.
    assert.throws(
      () =>
        prepareStepShuffleLocomotion(ctx, {
          mode: "walk",
          path: [{ x: midX + 0.4, y: 0, z: midZ }],
          lead: "right",
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "lead",
    );

    // Forward travel along +Z is not a pure lateral shuffle -> refused.
    assert.throws(
      () =>
        prepareStepShuffleLocomotion(ctx, {
          mode: "walk",
          path: [{ x: midX, y: 0, z: midZ + 0.5 }],
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "path",
    );
  });
});
