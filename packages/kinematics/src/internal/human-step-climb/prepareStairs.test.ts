import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMotionHumanClimbStairs } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IStanceReference } from "../human-gait/IStanceReference";
import { layTreads } from "../human-gait/layTreads";
import { prepareGuide } from "../human-gait/prepareGuide";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import { readSolePoints } from "../test/human-gait/readSolePoints";
import { standWalker } from "../test/human-travel/standWalker";
import { prepareStairs } from "./prepareStairs";

type Props = Parameters<typeof prepareStairs>[0]["props"];

const steps: IAutoMovieMotionHumanClimbStairs.ISteps = { period: 0.5, swing: 0.75, settle: 0.25, clearance: 0.02, edge: 0.01 };
const stance: IStanceMeasure = standWalker();
// Metre-scale coordinates and seconds after rigid transforms and cubic evaluation.
const rounding: number = 1e-9;

function climb(change: Partial<Props> = {}): ReturnType<typeof prepareStairs> {
  return prepareStairs({ type: "stepClimb", props: { count: 3, end: "together", steps, ...change } }, stance);
}
function accept(change: Partial<Props> = {}): NonNullable<ReturnType<typeof prepareStairs>["value"]> {
  const result = climb(change);
  if (!result.success) assert.fail(result.errors[0]!.reason);
  return result.value;
}

test("the final alternating step closes on the landing before the separate hold", () => {
  const { travel, clock } = accept();
  assert.deepEqual(clock.events.map((event) => event.name), [
    "toeOff1", "treadContact1", "toeOff2", "treadContact2",
    "toeOff3", "treadContact3", "toeOff4", "treadContact4",
  ]);
  assert.ok(nclose(clock.events[0]!.filmSecond, 0.125, rounding));
  assert.ok(nclose(clock.anchors.together!, 2, rounding));
  assert.equal(clock.anchors.treadContact4, clock.anchors.together);
  assert.ok(nclose(clock.seconds, 2.25, rounding));
  assert.equal(travel.seconds, clock.seconds);
  assert.deepEqual(travel.footfalls.map((step) => step.side), ["right", "left", "right", "left"]);
  assert.ok(nclose(travel.exit.position.y, 0.51, rounding));
  assert.equal(travel.on, undefined);
  assert.equal(accept({ on: "escalator" }).travel.on, "escalator");
});

test("step by step lowers the left lead and its partner onto every tread", () => {
  const { travel, clock } = accept({ direction: "down", pattern: "stepByStep", lead: "left" });
  assert.ok(nclose(clock.anchors.together!, 3, rounding));
  assert.deepEqual(travel.footfalls.map((step) => step.side), ["left", "right", "left", "right", "left", "right"]);
  for (const [i, y] of [-0.17, -0.17, -0.34, -0.34, -0.51, -0.51].entries())
    assert.ok(nclose(travel.footfalls[i]!.point.y, y, rounding));
});

test("invalid flight inputs are reported together and what has no law is refused", () => {
  const invalid = climb({ count: 0, riser: -1, steps: { ...steps, swing: 1, edge: -1 } });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error) => error.segments.join(".")),
    ["props.count", "props.riser", "props.steps.swing", "props.steps.edge"]);
  for (const change of [{ steps: undefined }, { rail: { point: "bar", hand: "left" } }] as const) {
    const result = climb(change);
    assert.ok(!result.success && result.errors[0]!.kind === "service");
  }
  for (const end of ["end", "treadContact2"]) {
    const result = climb({ end });
    assert.ok(!result.success && result.errors[0]!.kind === "reference");
  }
});

for (const direction of ["up", "down"] as const)
  test(`each ${direction} swing clears every nosing that it crosses and keeps the other foot planted`, () => {
    const { travel } = accept({ direction });
    const { entry, feet, body } = stance;
    const reference: IStanceReference = prepareStanceReference({ performer: "a", entry, feet,
      plans: [{ start: 0, action: "stair", lift: 0, plan: travel.plans[0]!.plan, guide: prepareGuide(travel.plans[0]!.plan.guide) }] });
    const treads = layTreads({ entry, body, count: 3, riser: 0.17, tread: 0.28, start: 0.05, direction });
    const crossed = new Set<number>();
    for (const [k, { leave, time, side }] of travel.footfalls.entries()) {
      const other = side === "left" ? "right" : "left";
      const planted = travel.footfalls.slice(0, k).filter((step) => step.side === other).at(-1)?.point ?? entry.feet[other].position;
      for (let sample: number = 1; sample < 200; ++sample) {
        const second: number = leave + (time - leave) * sample / 200;
        assert.ok(!reference.foot(side, second).bears && reference.foot(other, second).bears);
        const points = readSolePoints(reference, feet[side], side, second);
        for (const [i, { place, depth }] of treads.entries()) {
          const edge: number = place.position.z - depth / 2;
          if (points.heel.z > edge - 1e-6 || points.toe.z < edge + 1e-6) continue;
          crossed.add(i);
          const height: number = Math.max(place.position.y, treads[i - 1]?.place.position.y ?? 0);
          for (const point of Object.values(points))
            assert.ok(point.y >= height + steps.clearance - rounding, `edge ${i} at ${second}: ${point.y}`);
        }
        // While the other foot lies flat, its middle is where it landed.
        if (reference.foot(other, second).toes === 0) {
          const flat = readSolePoints(reference, feet[other], other, second);
          assert.ok(vclose(flat.ball, { ...planted, z: planted.z + feet[other].ball.z }, rounding));
        }
      }
    }
    assert.deepEqual([...crossed].sort(), [0, 1, 2]);
  });
