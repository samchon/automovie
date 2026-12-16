import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { heldToolContext } from "../test/motions/heldToolContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanPaintStroke } from "./prepareHumanPaintStroke";

describe("prepareHumanPaintStroke", () => {
  test("keeps the brush in the hand that holds it through the stroke", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: Parameters<typeof fixture.grips>[0] = requireMotionValue(prepareHumanPaintStroke(
      fixture.context<AutoMovieMotionHumanTasks.IPaintStroke>({
        brush: "tool",
        tip: "tip",
        surface: fixture.surface,
        path: { type: "polyline", points: [{ x: 0, y: 0, z: 0 }, { x: 0.02, y: 0, z: 0 }] },
        seconds: 0.5,
      }),
    ));
    assert.ok(fixture.grips(plan, "tool", "right"), "the right hand grips the brush over the act");
  });

  test("keeps only the entered base when no hand holds the brush", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const prepared: ReturnType<typeof prepareHumanPaintStroke> = prepareHumanPaintStroke(
      fixture.context<AutoMovieMotionHumanTasks.IPaintStroke>({
        brush: "absent",
        tip: "tip",
        surface: fixture.surface,
        path: { type: "polyline", points: [{ x: 0, y: 0, z: 0 }, { x: 0.02, y: 0, z: 0 }] },
        seconds: 0.5,
      }),
    );
    assert.equal(readMotionFinding(prepared).axis, "effector.prop");
    assert.ok(prepared.value !== null, "the entered base remains as the refused prefix");
    assert.equal(prepared.value.family, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }) => name.startsWith("trace.")));
  });

  test("keeps the paint family when the stroke itself is refused", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const prepared: ReturnType<typeof prepareHumanPaintStroke> = prepareHumanPaintStroke(
      fixture.context<AutoMovieMotionHumanTasks.IPaintStroke>({
        brush: "tool",
        tip: "tip",
        surface: fixture.surface,
        path: { type: "polyline", points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }] },
        seconds: 0.5,
      }),
    );
    assert.match(readMotionFinding(prepared).axis, /^keys\[\d+\]\.rightArm\.point$/);
    assert.ok(prepared.value !== null, "the held prefix remains under the refused stroke");
    assert.equal(prepared.value.family, "paintStroke");
    assert.equal(prepared.value.decisive, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }) => name.startsWith("trace.")));
  });
});
