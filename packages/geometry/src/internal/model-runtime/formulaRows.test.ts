import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelJoint,
  IAutoMovieModelRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelRecord } from "./IModelRecord";
import { formulaRows } from "./formulaRows";
import { modelAttempt } from "./modelAttempt";
import { readFormula } from "./readFormula";

type Term = IAutoMovieModelCouplingFormula.ITerm;

/** The turn of a wheel that stands 0.75 m beside the middle of an axle 2.7 m before the other. */
const steered: Term = {
  type: "atan",
  of: {
    type: "/",
    left: { type: "tan", of: "leader" },
    right: { type: "-", left: 1, right: { type: "*", left: 0.75 / 2.7, right: { type: "tan", of: "leader" } } },
  },
};

/** What a roll of 40 mm on a core of 20 mm sinks by the share of its area that has left. */
const sunk: Term = {
  type: "-",
  left: 0.04,
  right: { type: "sqrt", of: { type: "-", left: 0.0016, right: { type: "*", left: "leader", right: 0.0012 } } },
};

/** The straight way between two rows. */
function between(rows: readonly IJointLaw.IRow[], leader: number): number {
  const next: number = Math.max(1, rows.findIndex((row) => row.leader >= leader));
  const [a, b] = [rows[next - 1]!, rows[next]!];
  return a.follower + ((b.follower - a.follower) * (leader - a.leader)) / (b.leader - a.leader);
}

/** A block on a slide that hangs on a frame, tied by a rig. */
function tied(joints: readonly IAutoMovieModelJoint[], rig: IAutoMovieModelRig): IModelRecord {
  return assembleTestModel({
    id: "tied", name: "tied", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts: ["dial", "block"].map((id) => ({ id, shape: { type: "sphere", radius: 0.01 } })),
    connections: ["dial", "block"].map((part) => ({ child: { part }, parent: { part: null } })),
    joints: [...joints], rig, sites: [], physics: null, materials: [], images: [], fragments: [], lines: [],
  });
}

const slide = (travel?: number): IAutoMovieModelJoint =>
  ({ id: "settle", kind: "slider", at: { part: null }, carries: ["block"], rides: null, ...(travel !== undefined && { travel }) });
const dial: IAutoMovieModelJoint =
  { id: "turn", kind: "hinge", at: { part: null }, carries: ["dial"], rides: null, travel: 40, reverse: 40 };

test("the rows lie no farther from the formula than stated, with fewer rows where more is allowed", (): void => {
  const counts: number[] = [0.1, 0.01, 0.001].map((within) => {
    const rows = formulaRows({ value: steered, within }, [-40, 40]);
    for (let leader: number = -40; leader <= 40; leader += 0.37)
      // The search compares three places of each part, and the greatest miss lies near the middle one.
      assert.ok(Math.abs(between(rows, leader) - readFormula(steered, leader)) <= 1.05 * within);
    assert.ok(rows.some(({ leader, follower }) => leader === 0 && follower === 0));
    return rows.length;
  });
  assert.ok(counts[0]! < counts[1]! && counts[1]! < counts[2]!);
});

test("a formula is read four times for each part, however often its parts are halved", (): void => {
  for (const within of [0.1, 0.001, 0.00001]) {
    let readings: number = 0;
    // The type of the outer term is read once for each value of the formula.
    const counted: Term = {
      get type(): "atan" {
        ++readings;
        return "atan";
      },
      of: (steered as { readonly of: Term }).of,
    };
    const rows = formulaRows({ value: counted, within }, [-40, 40]);
    assert.deepEqual(rows, formulaRows({ value: steered, within }, [-40, 40]));
    const parts: number = rows.length - 1;
    // Both quarters of every part that was looked at are new, and so are the ends and the middles of the first eight.
    assert.ok(readings <= 4 * parts + 1, `${readings} readings for ${parts} parts`);
  }
});

test("a straight formula has a row at its ends and at rest alone", (): void => {
  const value: Term = { type: "*", left: 2, right: "leader" };
  assert.deepEqual(formulaRows({ value }, [-1, 3]), [-1, 0, 3].map((leader) => ({ leader, follower: 2 * leader })));
  assert.equal(formulaRows({ value }, [0, 3]).length, 2);
});

test("both wheels of a steered axle turn about one centre", (): void => {
  // The middle of the axle turns by 30 degrees, so the centre lies 2.7 / tan(30) aside.
  const aside: number = 2.7 / Math.tan(Math.PI / 6);
  assert.ok(Math.abs(readFormula(steered, 30) - (Math.atan(2.7 / (aside - 0.75)) * 180) / Math.PI) < 1e-10);
});

test("a joint follows a joint and a channel by a formula", (): void => {
  const by = (leader: string): IAutoMovieModelCouplingFormula => ({
    type: "formula", id: "sinking", leader: { of: leader }, follower: { of: "settle" },
    value: leader === "turn" ? { type: "*", left: 0.001, right: "leader" } : sunk,
  });
  const joint = tied([dial, slide()], { couplings: [by("turn")] });
  assert.deepEqual(joint.joints.find(({ id }) => id === "settle")!.axes[0]!.range, [-0.04, 0.04]);
  assert.equal(joint.laws!.length, 1);
  const channel = tied([slide(0.02)], {
    channels: [{ id: "unwound", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    couplings: [by("unwound")],
  });
  const [table] = channel.statedRig?.couplings ?? [];
  assert.ok(table?.type === "table");
  assert.ok(Math.abs(table.rows.at(-1)!.follower - 0.02) < 1e-15);
});

test("a leader without a range and a formula without a value are told, and the follower is released", (): void => {
  const fail = (value: Term, joints: readonly IAutoMovieModelJoint[]): string => {
    const result = modelAttempt("model.assembly", () => tied(joints, {
      couplings: [{ type: "formula", id: "sinking", leader: { of: "turn" }, follower: { of: "settle" }, value }],
    }));
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["rig", "couplings", 0]]);
    return result.errors[0]!.reason;
  };
  const endless: IAutoMovieModelJoint = { id: "turn", kind: "hinge", at: { part: null }, carries: ["dial"], rides: null, endless: true };
  assert.match(fail("leader", [endless, slide()]), /must be a joint or a channel with a range/);
  assert.match(fail({ type: "sqrt", of: "leader" }, [dial, slide()]), /has no sqrt/);
  assert.match(fail({ type: "+", left: 1, right: "leader" }, [dial, slide()]), /does not preserve rest/);
});

test("aliased periodic formulas and poles between coarse probes are resolved or refused, while affine laws evaluate endpoints only", (): void => {
  // Aliased sine: zero at every i/16, but 1 at 1/64.
  const aliased: Term = { type: "sin", of: { type: "*", left: 5760, right: "leader" } };
  const waved = formulaRows({ value: aliased, within: 0.01 }, [0, 1]);
  assert.ok(Math.abs(between(waved, 1 / 64) - 1) <= 0.01, `missed peak at 1/64: ${between(waved, 1 / 64)}`);
  // Pole at 1/32 lies between 0 and 1/16 coarse samples.
  const pole: Term = { type: "/", left: "leader", right: { type: "-", left: "leader", right: 1 / 32 } };
  assert.throws(() => formulaRows({ value: pole, within: 1000 }, [0, 1]), RangeError);
  // Control: pole outside [0, 1] is accepted within tolerance.
  const safePole: Term = { type: "/", left: "leader", right: { type: "-", left: "leader", right: 2 } };
  const safeRows = formulaRows({ value: safePole, within: 0.01 }, [0, 1]);
  assert.ok(Math.abs(between(safeRows, 0.5) - readFormula(safePole, 0.5)) <= 0.01);
  // Affine formula evaluates at most 3 points (ends and rest).
  let affineReads: number = 0;
  const affine: Term = {
    get type(): "*" {
      ++affineReads;
      return "*";
    },
    left: 2,
    right: "leader",
  };
  assert.deepEqual(formulaRows({ value: affine }, [-1, 3]), [-1, 0, 3].map((leader) => ({ leader, follower: 2 * leader })));
  assert.ok(affineReads <= 3, `affine formula read ${affineReads} times`);
});

test("uses exact quadratic chord bound and piecewise-affine kink splits while certifying domain, rest and overflow", (): void => {
  const sq: Term = { type: "*", left: "leader", right: "leader" };
  // Exact max chord error of x^2 on h is h^2 / 4:
  // within = 0.02 -> h <= sqrt(0.08) = 0.2828 -> 4 intervals (5 rows); 3 intervals misses by 1/36 = 0.0278 > 0.02.
  const q02 = formulaRows({ value: sq, within: 0.02 }, [0, 1]);
  assert.equal(q02.length, 5, `expected 5 rows (4 intervals) for x^2 at 0.02, got ${q02.length}`);
  for (let i: number = 0; i <= 200; ++i) {
    const x: number = i / 200;
    assert.ok(Math.abs(between(q02, x) - x * x) <= 0.02 + 1e-12);
  }
  // within = 0.005 -> h <= sqrt(0.02) = 0.1414 -> 8 intervals (9 rows); 7 intervals misses by 1/196 = 0.00510 > 0.005.
  const q005 = formulaRows({ value: sq, within: 0.005 }, [0, 1]);
  assert.equal(q005.length, 9, `expected 9 rows (8 intervals) for x^2 at 0.005, got ${q005.length}`);
  for (let i: number = 0; i <= 200; ++i) {
    const x: number = i / 200;
    assert.ok(Math.abs(between(q005, x) - x * x) <= 0.005 + 1e-12);
  }
  // Rest preservation on signed quadratic range [-1, 1].
  const signedSq = formulaRows({ value: sq, within: 0.02 }, [-1, 1]);
  assert.ok(signedSq.some(({ leader, follower }) => leader === 0 && follower === 0));
  assert.equal(signedSq.length, 9);

  // Piecewise-affine max/min splits directly at exact crossing kinks instead of bisecting to tolerance.
  const deadzone: Term = { type: "max", left: 0, right: { type: "-", left: "leader", right: 0.3 } };
  const dzRows = formulaRows({ value: deadzone, within: 1e-4 }, [0, 1]);
  assert.equal(dzRows.length, 3, `expected 3 rows for single-kink max, got ${dzRows.length}`);
  for (const x of [0, 0.15, 0.3, 0.65, 1])
    assert.ok(Math.abs(between(dzRows, x) - Math.max(0, x - 0.3)) <= 1e-12);

  const clamped: Term = {
    type: "min",
    left: 0.5,
    right: { type: "max", left: 0, right: { type: "-", left: "leader", right: 0.2 } },
  };
  const clampRows = formulaRows({ value: clamped, within: 1e-4 }, [0, 1]);
  assert.equal(clampRows.length, 4, `expected 4 rows for two-kink clamp, got ${clampRows.length}`);
  for (const x of [0, 0.1, 0.2, 0.45, 0.7, 0.85, 1])
    assert.ok(Math.abs(between(clampRows, x) - Math.min(0.5, Math.max(0, x - 0.2))) <= 1e-12);

  // Internal overflow in a quadratic formula must still throw RangeError.
  const hugeSq: Term = { type: "*", left: 1e200, right: { type: "*", left: "leader", right: "leader" } };
  assert.throws(() => formulaRows({ value: hugeSq, within: 1 }, [0, 1e100]), RangeError);
});

test("guards rounded knots, evaluation cancellation, and underflowing piecewise slopes against excess error", (): void => {
  // 1. Rounded knots at large B = 2^52: (x - B)^2 on [B, B + 6] with within = 0.6.
  const B: number = 2 ** 52;
  const shiftedSq: Term = {
    type: "*",
    left: { type: "-", left: "leader", right: B },
    right: { type: "-", left: "leader", right: B },
  };
  const shiftedRows = formulaRows({ value: shiftedSq, within: 0.6 }, [B, B + 6]);
  for (let i: number = 1; i < shiftedRows.length; ++i)
    assert.ok(shiftedRows[i]!.leader > shiftedRows[i - 1]!.leader, "knots must be strictly increasing");
  for (let k: number = 0; k <= 6; ++k) {
    const x: number = B + k;
    assert.ok(
      Math.abs(between(shiftedRows, x) - readFormula(shiftedSq, x)) <= 0.6 + 1e-12,
      `exceeded within at B+${k}: ${between(shiftedRows, x)} vs ${readFormula(shiftedSq, x)}`,
    );
  }

  // 2. Evaluation cancellation: x^2 + ((2^54 + 4x) - 2^54) on [0, 1] with within = 0.1.
  const cancelTerm: Term = {
    type: "+",
    left: { type: "*", left: "leader", right: "leader" },
    right: {
      type: "-",
      left: { type: "+", left: 2 ** 54, right: { type: "*", left: 4, right: "leader" } },
      right: 2 ** 54,
    },
  };
  let cancelPublished: IJointLaw.IRow[] | null = null;
  try {
    cancelPublished = formulaRows({ value: cancelTerm, within: 0.1 }, [0, 1]);
  } catch (err) {
    assert.ok(err instanceof RangeError);
  }
  if (cancelPublished !== null) {
    for (const x of [0, 0.25, 0.5, 0.75, 1]) {
      assert.ok(
        Math.abs(between(cancelPublished, x) - readFormula(cancelTerm, x)) <= 0.1 + 1e-12,
        `published table exceeded within at ${x}`,
      );
    }
  }

  // 3. Slope underflow in piecewise-affine max: max(0, ((x * 2^-600) * 2^-600) * 2^200 - 0.5) on [0, 2^1000].
  const underflowMax: Term = {
    type: "max",
    left: 0,
    right: {
      type: "-",
      left: {
        type: "*",
        left: {
          type: "*",
          left: { type: "*", left: "leader", right: 2 ** -600 },
          right: 2 ** -600,
        },
        right: 2 ** 200,
      },
      right: 0.5,
    },
  };
  // At x = 2^999, ((2^999 * 2^-600) * 2^-600) * 2^200 = 2^-1 = 0.5 -> max(0, 0) = 0 (not 0.25!).
  const underRows = formulaRows({ value: underflowMax, within: 0.01 }, [0, 2 ** 1000]);
  assert.ok(
    Math.abs(between(underRows, 2 ** 999) - readFormula(underflowMax, 2 ** 999)) <= 0.01,
    `missed kink at 2^999: ${between(underRows, 2 ** 999)} vs ${readFormula(underflowMax, 2 ** 999)}`,
  );
});

test("a winding pays area, preserves its bore and stops at the retained radial depth", () => {
  for (const [fullRadius, coreRadius, retained, unit] of [
    [0.0225, 0.005, 0.05, "m"],
    [0.09, 0.045, 0, "share"],
    [0.055, 0.038, 0, "share"],
    [0.06, 0.038, 0, "share"],
    [1e160, 7e159, 0.2, "share"],
    [1e-170, 9e-171, 0.4, "share"],
    [1, 1 - 1e-10, 0, "m"],
  ] as const) {
    const value = { type: "winding", fullRadius, coreRadius, retained, unit } as const;
    const scale = unit === "m" ? 1 : fullRadius;
    const travel = (1 - retained) * (fullRadius - coreRadius) / scale;
    const within = travel / 5000;
    const rows = formulaRows({ value, within }, [0, 1]);
    assert.deepEqual(rows[0], { leader: 0, follower: 0 });
    assert.equal(rows.at(-1)!.leader, 1);
    assert.ok(Math.abs(rows.at(-1)!.follower - travel) <= 2 * Number.EPSILON * travel);
    if (retained === 0) assert.equal(rows.at(-1)!.follower, travel);
    const bore = coreRadius / fullRadius;
    for (let step = 0; step <= 1000; ++step) {
      const paid = step / 1000;
      const remaining = Math.sqrt((1 - paid) + paid * bore ** 2);
      const actual = between(rows, paid);
      const expected = Math.min(travel, (1 - remaining) * (fullRadius / scale));
      const rounding = 4 * Number.EPSILON * (fullRadius / scale);
      assert.ok(Math.abs(actual - expected) <= within + rounding, `${paid}: ${actual} vs ${expected}`);
    }
  }
});

test("a winding rejects crossed walls, unrepresentable relative area and invalid shares", () => {
  const valid = { type: "winding", fullRadius: 0.05, coreRadius: 0.01, retained: 0, unit: "m" } as const;
  for (const coreRadius of [-1, 0, 0.05, 0.06, NaN])
    assert.throws(() => formulaRows({ value: { ...valid, coreRadius } }, [0, 1]), /core radius/);
  for (const retained of [-0.1, 1, NaN])
    assert.throws(() => formulaRows({ value: { ...valid, retained } }, [0, 1]), /retained fraction/);
  for (const range of [[-0.01, 1], [0, 1.01], [1, 0]] as const)
    assert.throws(() => formulaRows({ value: valid }, range), /paid share/);
  assert.throws(() => formulaRows({ value: { ...valid, coreRadius: 1e-200 } }, [0, 1]), /core area/);
});

test("a crossed winding reports the coupling during model assembly", () => {
  const result = modelAttempt("model.assembly", () => tied([slide(0.02)], {
    channels: [{ id: "paid", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    couplings: [{
      type: "formula", id: "shrinking", leader: { of: "paid" }, follower: { of: "settle" },
      value: { type: "winding", fullRadius: 0.03, coreRadius: 0.04, retained: 0, unit: "m" },
    }],
  }));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["rig", "couplings", 0]]);
  assert.match(result.errors[0]!.reason, /core radius/);
});
