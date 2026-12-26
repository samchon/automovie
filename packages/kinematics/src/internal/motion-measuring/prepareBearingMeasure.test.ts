import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { partedLoad } from "../test/partedLoad";
import type { IBearing } from "./IBearing";
import type { IMeasureOpen } from "./IMeasureOpen";
import { prepareBearingMeasure } from "./prepareBearingMeasure";

test("support excludes a detached subtree from both the weight and its moment", (): void => {
  const measure: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(partedLoad());
  for (const [second, side, kg] of [
    [1, "left", 8], [0.5, "left", 10], [0.5, "right", 8], [0, "right", 10], [1, "left", 8],
  ] as const) {
    const found: IBearing | IMeasureOpen = measure.bearing([1], second, side, 1e-4, true);
    assert.ok(!("type" in found));
    const load: AutoMovieKinematicsMassSupport.ILoad = found.support.loads![0]!;
    assert.ok(Math.abs(load.force.y - kg * 9.81) <= 1e-10);
    assert.ok(Math.abs(load.point.x - (kg === 8 ? 0 : 0.2)) <= 1e-10);
    const reserve: number | IMeasureOpen = measure.reserve([1], second, side, 1e-4, true);
    assert.ok(typeof reserve === "number" && Math.abs(reserve - (kg === 8 ? 0.5 : 0.3)) <= 1e-10);
  }
});

test("neither the order of the seconds nor another question between them changes a load or a reserve", (): void => {
  const { kept, fresh } = readEveryOrder(
    () => {
      const measure: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(partedLoad());
      return ({ second, side, ask }) => {
        if (ask === "loads") return measure.bearing([1], second, side, 1e-4, true);
        return ask === "contacts" ? measure.contactsAt(0, 1, second) : measure.reserve([1], second, side, ask, false);
      };
    },
    ([[0, "right"], [0.5, "left"], [0.5, "right"], [1, "left"]] as const).flatMap(([second, side]) =>
      (["loads", "contacts", 1e-4, 1e-2] as const).map((ask) => ({ second, side, ask }))),
  );
  assert.deepEqual(kept, fresh);
});
