import { nclose } from "@automovie/config";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { balanceAllocated } from "./balanceAllocated";

type Place = readonly [number, number, number];
type Turn = readonly [number, number, number, number];
type Port = readonly [xyz: Place, xyzw?: Turn];
type Stated = Omit<IAutoMoviePartAssembly.IBalance, "at">;

const UPRIGHT: Turn = [0, 0, 0, 1];
const ORIGIN: Place = [0, 0, 0];
const OPEN: IAutoMoviePartLeaf.Weight = { type: "allocated" };

/** The binary sum lies 5.6e-17 above the decimal that it stands for. */
const SUM: number = 0.1 + 0.2;

/** A short bar about its own origin. */
function bar(
  ports: Readonly<Record<string, Port>>, weight: IAutoMoviePartLeaf.Weight = OPEN,
): IAutoMoviePartLeaf {
  return {
    type: "leaf",
    element: { shape: { type: "cylinder", radius: 0.01, height: 0.1 }, weight, color: "#808080", roughness: 0.5 },
    ports: Object.fromEntries(Object.entries(ports).map(([name, [xyz, xyzw = UPRIGHT]]) =>
      [name, { frame: { xyz, xyzw }, accepts: "both" as const }])),
  };
}

/** Bars whose own port `at` stands on the port of `low` that has their name. */
function scale(
  bars: Readonly<Record<string, IAutoMoviePartLeaf>>, balance: Stated,
  { on = "at", order = Object.keys(bars), totalKg = 3 }: {
    readonly on?: string;
    readonly order?: readonly string[];
    readonly totalKg?: number;
  } = {},
) {
  const part: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "low",
    uses: Object.fromEntries(order.map((use) => [use, { part: bars[use]! }])),
    joins: Object.fromEntries(order.filter((use) => use !== "low").map((use) =>
      [use, { type: "fixed" as const, from: { use: "low", name: use }, to: { use, name: "at" } }])),
    ports: { at: { use: "low", name: "at" } },
    totalKg,
    balance: { at: { use: "low", name: on }, ...balance },
  };
  return AutoMovieGeometryModel.assemblePart({ id: "scale", root: { part } });
}

/** The kilograms of two bars, after they are found to balance. */
function balanced(made: ReturnType<typeof scale>): readonly [low: number, high: number] {
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  assert.deepEqual(made.value.unknownMass, []);
  const { masses } = made.value.model;
  return [masses["low:low"] ?? 0, masses["high:high"] ?? 0];
}

function halves(made: ReturnType<typeof scale>, label: string): void {
  const [low, high] = balanced(made);
  assert.ok(nclose(low, 1.5, 1e-12) && nclose(high, 1.5, 1e-12), `${label}: ${low} and ${high} kg`);
}

test("arms that a rounding parts are one lever, and arms that a nanometre parts are two", () => {
  const split = (gap: number, arm: number = 0) => balanceAllocated([
    { share: null, volume: 1, arm, first: true },
    { share: null, volume: 1, arm: arm + gap, first: false },
  ], 3, { kilograms: 0, moment: 0 }, 1e-12);
  for (const gap of [0, 1e-17, -1e-17])
    assert.deepEqual(split(gap), { masses: [1.5, 1.5], split: 0.5, off: null });
  // The plane goes through the first centre, which then carries all.
  for (const gap of [1e-9, -1e-9]) assert.deepEqual(split(gap).masses, [3, 0]);
  const missed = split(0, 0.2);
  assert.deepEqual(missed.masses, [1.5, 1.5]);
  assert.ok(nclose(missed.off!, 0.2, 1e-15));
});

test("bars on one level share the mass however their places are written, turned and ordered", () => {
  const written = { low: bar({ at: [ORIGIN], high: [[0, 0.3, 0]] }), high: bar({ at: [[0, SUM, 0]] }) };
  for (const against of ["low", "high"])
    for (const order of [["low", "high"], ["high", "low"]])
      halves(scale(written, { against: [against] }, { order }), `written, ${against}, ${order}`);
  for (const degrees of [30, 90, 137]) {
    const angle: number = degrees * (Math.PI / 180);
    const turn: Turn = [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
    // The second bar lies along the turned plane of balance.
    const beside: Place = [0.3 * Math.cos(angle), 0.3 * Math.sin(angle), 0];
    const turned = { low: bar({ at: [ORIGIN, turn], high: [beside] }), high: bar({ at: [ORIGIN] }) };
    for (const order of [["low", "high"], ["high", "low"]]) {
      halves(scale(turned, { against: ["low"] }, { order }), `${degrees} degrees, ${order}`);
      // Every split has its centre on that level, so none reaches a plane above it.
      const missed = scale(turned, { against: ["low"], offset: 0.2 }, { order });
      assert.ok(!missed.success);
      assert.deepEqual(missed.errors.map(({ kind, segments }) => [kind, ...segments]), [["range", "root", "balance"]]);
      assert.ok(nclose(Number(missed.errors[0]!.value), -0.2, 1e-12));
    }
  }
});

test("a plane written as 0.3 m meets a place at 0.1 + 0.2 m, and one a nanometre beyond it does not", () => {
  const level = { low: bar({ at: [ORIGIN], high: [ORIGIN], sum: [[0, SUM, 0]] }), high: bar({ at: [ORIGIN] }) };
  halves(scale(level, { against: ["low"], offset: -0.3 }, { on: "sum" }), "port at the sum");

  const upright = (height: number) =>
    ({ low: bar({ at: [ORIGIN], high: [[0, height, 0]] }), high: bar({ at: [ORIGIN] }) });
  const formula = { operator: "+", left: 0.1, right: 0.2 } as const;
  // The plane goes through the upper bar, so the lower one carries exactly nothing.
  for (const [height, offset] of [[SUM, 0.3], [0.3, SUM], [0.3, formula]] as const)
    for (const against of ["low", "high"])
      assert.deepEqual(balanced(scale(upright(height), { against: [against], offset })), [0, 3]);
  assert.deepEqual(balanced(scale(upright(0.3), { against: ["low"] })), [3, 0]);

  const inside = balanced(scale(upright(0.3), { against: ["low"], offset: 0.3 - 1e-9 }));
  // The law of the lever leaves a share of 1e-9 / 0.3 below.
  assert.ok(nclose(inside[0], 1e-8, 1e-14), `${inside[0]} kg`);
  const outside = scale(upright(0.3), { against: ["low"], offset: 0.3 + 1e-9 });
  assert.ok(!outside.success);
  assert.deepEqual(outside.errors.map(({ kind, segments }) => [kind, ...segments]), [["range", "root", "balance"]]);
  assert.ok(nclose(Number(outside.errors[0]!.value), -1e-9, 1e-14));
  assert.equal(outside.value!.model.masses["high:high"], 3);
});

test("the order in which bars are written moves no bit of a split or its finding", () => {
  const weights: Readonly<Record<string, readonly [kg: number, height: number]>> =
    { a: [0.1, 0.2], b: [0.2, 0.7], c: [0.3, 1.1] };
  // Two orders of adding the known weights differ in their last bit.
  assert.notEqual(0.1 + 0.2 + 0.3, 0.3 + 0.2 + 0.1);
  const bars: Record<string, IAutoMoviePartLeaf> = {
    low: bar({
      at: [ORIGIN], high: [[0, 0.5, 0]],
      ...Object.fromEntries(Object.entries(weights).map(([name, [, height]]): [string, Port] => [name, [[0, height, 0]]])),
    }),
    high: bar({ at: [ORIGIN] }),
    ...Object.fromEntries(Object.entries(weights).map(([name, [kg]]) =>
      [name, bar({ at: [ORIGIN] }, { type: "measured", kg })])),
  };
  const orders = [["low", "high", "a", "b", "c"], ["c", "b", "a", "high", "low"], ["b", "high", "c", "low", "a"]];
  for (const offset of [0.4, 0.9]) {
    const [first, ...others] = orders.map((order) => {
      const made = scale(bars, { against: ["low"], offset }, { order });
      const { masses, properties } = made.value!.model;
      return { masses, properties, errors: made.success ? [] : made.errors };
    });
    for (const other of others) assert.deepEqual(other, first);
    assert.equal(first!.errors.length, offset === 0.4 ? 0 : 1);
    if (offset === 0.4) {
      // The known moment is 0.49 kg m of the 1.2 that 3 kg need, and the upper bar gives the rest at 0.5 m.
      assert.ok(nclose(first!.masses["high:high"]!, 1.42, 1e-12));
      assert.ok(nclose(first!.masses["low:low"]!, 0.98, 1e-12));
    }
  }
});

test("a group that carries nothing is known, and a share that vanishes is told", () => {
  const bars = {
    low: bar({ at: [ORIGIN], dust: [ORIGIN], high: [[0, 0.3, 0]] }, { type: "allocated", share: 1 }),
    dust: bar({ at: [ORIGIN] }, { type: "allocated", share: Number.MIN_VALUE }),
    high: bar({ at: [ORIGIN] }),
  };
  const against: readonly string[] = ["low", "dust"];
  const empty = scale(bars, { against, offset: 0.3 }, { totalKg: 1e-10 });
  assert.deepEqual(balanced(empty), [0, 1e-10]);
  // What carries nothing still has a body to touch.
  for (const id of ["low:low", "dust:dust"]) assert.ok(empty.value!.solids[id]!.length > 0);

  const vanished = scale(bars, { against, offset: 0.15 }, { totalKg: 1e-10 });
  assert.ok(!vanished.success);
  assert.deepEqual(vanished.errors.map(({ kind, segments }) =>
    [kind, segments.includes("dust"), segments.at(-1)]), [["range", true, "share"]]);
  assert.deepEqual(vanished.value?.unknownMass, ["dust:dust"]);
  for (const id of ["low:low", "high:high"])
    assert.ok(nclose(vanished.value!.model.masses[id]!, 0.5e-10, 1e-22));
});
