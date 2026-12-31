import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { heldShift } from "./heldShift";
import { pressWish } from "./pressWish";
import { rankRates } from "./rankRates";

const freedomOf = (
  kind: IPoseProblem.IFreedom["kind"],
  axis: number,
  coordinate: number,
): IPoseProblem.IFreedom => ({
  body: 0,
  kind,
  axis,
  coordinate,
  scale: 1,
  width: 1,
  step: 1,
  cost: 1,
  comfort: null,
  habit: false,
});

describe("pose-solve ranked tolerances", (): void => {
  test("heldShift accepts an exact tangent projection whose residual is within 1e-4 instead of rejecting above 1e-9", (): void => {
    // 7 freedoms: 6 root (shift x,y,z + spin x,y,z) + 1 hinge turn at index 6.
    const freedoms: IPoseProblem["freedoms"] = [
      freedomOf("shift", 0, -1),
      freedomOf("shift", 1, -1),
      freedomOf("shift", 2, -1),
      freedomOf("spin", 0, -1),
      freedomOf("spin", 1, -1),
      freedomOf("spin", 2, -1),
      freedomOf("turn", -1, 0),
    ];
    const rowOf = (statement: number, change: readonly number[], lower: number): IPoseRow => ({
      statement,
      pair: -1,
      part: null,
      limit: null,
      ask: { type: "hold", surfaces: null } as unknown as IPoseRow["ask"],
      value: 0,
      change: Float64Array.from(change),
      along: null,
      lower,
      upper: lower,
      weight: 1,
      unit: "m",
      tolerance: 1e-3,
      rate: 0,
      drift: null,
    });
    // Two opposing pins along y (solvable by hinge freedom 6 with 0.1 m lever / 1e-3 m tolerance)
    // with a tiny 1e-5 discrepancy on x (unreachable along x alone, leaving exact residual 5e-6
    // > 1e-9 and <= 1e-4 on each pin).
    const rows: readonly IPoseRow[] = [
      rowOf(0, [1, 0, 0, 0, 0, 0, 0], 5e-6),
      rowOf(0, [0, 1, 0, 0, 0, 0, 100], 2),
      rowOf(0, [0, 0, 1, 0, 0, 0, 0], 0),
      rowOf(1, [1, 0, 0, 0, 0, 0, 0], -5e-6),
      rowOf(1, [0, 1, 0, 0, 0, 0, -100], -2),
      rowOf(1, [0, 0, 1, 0, 0, 0, 0], 0),
    ];
    const problem = {
      bodies: [{ body: 0, root: true, first: 0, reach: 1 }],
      freedoms,
      props: {
        solids: null,
        masses: [],
        rates: null,
        reach: null,
        staging: {
          statements: [
            { statement: { type: "relation" } },
            { statement: { type: "relation" } },
          ],
        },
      },
    } as unknown as IPoseProblem;
    const state = {
      findings: [],
      rows: [rows],
      box: {
        least: Float64Array.from(freedoms, () => -10),
        most: Float64Array.from(freedoms, () => 10),
        dents: [],
        lines: [],
      },
    } as unknown as IPoseState;

    const shift = heldShift(problem, state);
    assert.ok(shift !== null, "heldShift must produce a step");
    // Exact projection solves the opposing y pins with hinge step = 0.02 exactly (zero damping).
    // Old 1e-9 threshold rejected exact (residual 5e-6 > 1e-9) and fell back to damped balance,
    // shrinking shift[6] to ~0.019512 (2.4% loss due to turn curvature weight = reach / (2 * tol) = 500).
    assert.ok(Math.abs(shift[6]! - 0.02) < 1e-12, `expected exact hinge step 0.02, got ${shift[6]}`);
  });

  test("pressWish and rankRates converge accurately", (): void => {
    const freedoms: IPoseProblem["freedoms"] = [
      freedomOf("turn", -1, 0),
      freedomOf("turn", -1, 1),
    ];
    const wish: readonly IPoseRow[] = [
      {
        statement: 1,
        pair: -1,
        part: null,
        limit: null,
        value: 0,
        change: Float64Array.of(1, 0),
        along: null,
        lower: 0.4,
        upper: 0.4,
        weight: 1,
        unit: "m",
        tolerance: 1e-3,
        rate: 0,
        drift: null,
      },
    ];
    const strong: readonly IPoseRow[] = [
      {
        statement: 0,
        pair: -1,
        part: null,
        limit: null,
        value: 0,
        change: Float64Array.of(1, 1),
        along: null,
        lower: 0.2,
        upper: 0.2,
        weight: 1,
        unit: "m",
        tolerance: 1e-3,
        rate: 0,
        drift: null,
      },
    ];
    const pressed = pressWish(
      { freedoms },
      {
        rows: [strong, wish],
        ease: {
          cost: 0,
          weights: Float64Array.of(1, 1),
          offsets: Float64Array.of(0, 0),
          bends: Float64Array.of(1, 1),
        },
        box: {
          least: Float64Array.of(-1, -1),
          most: Float64Array.of(1, 1),
          dents: [],
          lines: [],
          limits: [],
        } as unknown as IPoseState["box"],
      },
      1,
      wish,
    );
    assert.equal(pressed.success, true);
    assert.equal(pressed.value.program.stopped, "settled");
    // keeps relaxes strong's lower bound to min(0.2, 0) = 0, so 0 <= x0 + x1 <= 0.2;
    // with wish x0 = 0.4, shortest step gives x0 = 0.4, x1 = -0.2.
    assert.ok(Math.abs(pressed.value.program.step[0]! - 0.4) < 1e-4);
    assert.ok(Math.abs(pressed.value.program.step[1]! + 0.2) < 1e-4);

    const rated = rankRates(
      [[
        {
          change: Float64Array.of(1, 0),
          least: 0.5,
          most: 0.5,
          weight: 1,
          sharpness: 0,
          statement: -1,
          behind: [null, null],
          speed: null,
        },
        {
          change: Float64Array.of(1, 0),
          least: 0.3,
          most: 0.3,
          weight: 1,
          sharpness: 0,
          statement: -1,
          behind: [null, null],
          speed: null,
        },
      ]],
      Float64Array.of(1, 1),
      Float64Array.of(0, 0),
    );
    assert.equal(rated.success, true);
    assert.equal(rated.value.stopped, "settled");
    assert.ok(Math.abs(rated.value.step[0]! - 0.4) < 1e-4);
    // #7797: count actual active-set solver iterations (rounds), not iteration caps.
    assert.ok(rated.value.rounds >= 1 && rated.value.rounds <= 4, `expected small actual rankRates rounds, got ${rated.value.rounds}`);
    assert.ok(pressed.value.program.rounds >= 1 && pressed.value.program.rounds <= 4, `expected small actual pressWish rounds, got ${pressed.value.program.rounds}`);
  });
});
