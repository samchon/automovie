import { nclose } from "@automovie/config";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const level = [0, 0, 0, 1] as const;

/** A short bar about its own origin, with ports at some heights. `down` looks the other way. */
const bar = (weight: IAutoMoviePartLeaf.Weight): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: { shape: { type: "cylinder", radius: 0.01, height: 0.1 }, weight, color: "#808080", roughness: 0.5 },
  ports: {
    at: { frame: { xyz: [0, 0, 0], xyzw: level }, accepts: "both" },
    half: { frame: { xyz: [0, 0.5, 0], xyzw: level }, accepts: "both" },
    whole: { frame: { xyz: [0, 1, 0], xyzw: level }, accepts: "both" },
    down: { frame: { xyz: [0, 0, 0], xyzw: [1, 0, 0, 0] }, accepts: "both" },
  },
});

const open = { type: "allocated" } as const;

test("equal arms and exact endpoint balances meet the declared plane", () => {
  for (const [name, offset, kg] of [
    ["at", 0, 1.5], ["half", 0, 3], ["half", 0.5, 0],
  ] as const) {
    const made = make(stack({ low: [bar(open), ""], high: [bar(open), name] }, {
      at: { use: "low", name: "at" }, offset, against: ["low"],
    }));
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    holds(made, { "low:low": kg, "high:high": 3 - kg }, offset);
    assert.deepEqual(made.value.unknownMass, []);
  }
});

test("a total must be positive and representable before allocation", () => {
  for (const total of [0, -1, Infinity]) {
    const made = make(stack({ low: [bar(open), ""] }, null, total));
    assert.ok(!made.success);
    assert.deepEqual(made.errors.map(({ segments }) => segments), [["root", "totalKg"]]);
    assert.deepEqual(made.value?.masses, {});
  }
});

/** Parts that stand on the ports of the first one, `low`. */
const stack = (
  parts: Readonly<Record<string, readonly [IAutoMoviePartUse["part"], string]>>,
  balance: IAutoMoviePartAssembly["balance"] | null,
  totalKg: number | null = 3,
): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "low",
  uses: Object.fromEntries(Object.entries(parts).map(([use, [part]]) => [use, { part }])),
  joins: Object.fromEntries(Object.entries(parts).slice(1).map(([use, [, name]]) =>
    [use, { type: "fixed", from: { use: "low", name }, to: { use, name: "at" } }])),
  ports: { at: { use: "low", name: "at" } },
  ...(totalKg !== null && { totalKg }),
  ...(balance && { balance }),
});

const make = (part: IAutoMoviePartAssembly) =>
  AutoMovieGeometryModel.assemblePart({ id: "bat", root: { part }, bindings: { reach: 0.4 }, units: { reach: "m" } });

const holds = (made: ReturnType<typeof make>, masses: Readonly<Record<string, number>>, height: number): void => {
  const { model } = made.value!;
  for (const [part, kg] of Object.entries(masses))
    assert.ok(nclose(model.masses[part] ?? 0, kg, 1e-12), `${part}: ${model.masses[part]} against ${kg}`);
  assert.ok(nclose(model.properties!.centerOfMass.y, height, 1e-12), `balances at ${model.properties!.centerOfMass.y}`);
};

test("a referenced open group reaches its enclosing budget and fails only as a standalone root", () => {
  const part = stack({
    low: [bar({ type: "allocated", share: 1 }), ""],
    high: [bar({ type: "allocated", share: 3 }), "half"],
  }, null, null);
  const root = { part };
  const standalone = AutoMovieGeometryModel.assemblePart({ id: "group", root });
  assert.ok(!standalone.success);
  assert.equal(standalone.errors.length, 2);
  const inner = AutoMovieGeometryModel.assemblePart({ id: "group", root, reference: true, mass: "omit" });
  assert.ok(inner.success, JSON.stringify(inner.success || inner.errors));
  const outer = stack({
    low: [bar(open), ""], barrel: [{ type: "reference", target: "part-model", id: "group" }, "half"],
  }, { at: { use: "low", name: "at" }, offset: 0.35, against: ["barrel"] });
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bat", root: { part: outer }, resolveCompiled: () => inner.value,
  });
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  holds(made, { "low:low": 1.8, "barrel:low:low": 0.3, "barrel:high:high": 0.9 }, 0.35);
  assert.deepEqual(made.value.unknownMass, []);
});

test("a stated balance divides what a total leaves by the law of the lever", (): void => {
  const two = { low: [bar(open), ""], high: [bar(open), "half"] } as const;
  // Bars at 0 and 0.5 m balance at 0.2 m as 0.3 to 0.2.
  for (const [at, offset, against] of [
    ["at", 0.2, "low"],
    ["at", { operator: "/", left: { dimension: "reach" }, right: 2 }, "high"],
    ["down", -0.2, "low"],
    ["half", -0.3, "low"],
  ] as const) {
    const made = make(stack(two, { at: { use: "low", name: at }, offset, against: [against] }));
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    holds(made, { "low:low": 1.8, "high:high": 1.2 }, 0.2);
  }

  // A known kilogram at 1 m leaves 2, whose moments about 0.5 m meet its own: 1 at 0 and 1 at 0.5.
  const loaded = make(stack({ ...two, head: [bar({ type: "measured", kg: 1 }), "whole"] },
    { at: { use: "low", name: "half" }, against: ["low"] }));
  assert.ok(loaded.success);
  holds(loaded, { "low:low": 1, "high:high": 1, "head:head": 1 }, 0.5);

  // An assembly within counts whole. Its own two parts keep their shares of 1 to 3, so it lies at 0.875 m.
  const inner = stack({ low: [bar({ type: "allocated", share: 1 }), ""], high: [bar({ type: "allocated", share: 3 }), "half"] }, null, null);
  const nested = make(stack({ low: [bar(open), ""], barrel: [inner, "half"] },
    { at: { use: "low", name: "at" }, offset: 0.35, against: ["barrel"] }));
  assert.ok(nested.success, JSON.stringify(nested.success || nested.errors));
  holds(nested, { "low:low": 1.8, "barrel:low:low": 0.3, "barrel:high:high": 0.9 }, 0.35);
});

test("a balance that nothing can meet is told and leaves the nearest whole", (): void => {
  const two = { low: [bar(open), ""], high: [bar(open), "half"] } as const;
  const on = (name: string, offset: number, against: readonly string[] = ["low"]) =>
    ({ at: { use: "low", name }, offset, against });
  for (const [part, told, masses, height] of [
    // Beyond both bars all goes to the nearer one.
    [stack(two, on("at", 0.8)), [["range", "balance"]], { "low:low": 0, "high:high": 3 }, 0.5],
    [stack(two, on("at", -0.1)), [["range", "balance"]], { "low:low": 3, "high:high": 0 }, 0],
    // Where the statement says nothing that can be read, the volumes divide the mass.
    [stack(two, on("lost", 0.2)), [["reference", "balance", "at", "name"]], { "low:low": 1.5, "high:high": 1.5 }, 0.25],
    [stack(two, on("at", 0.2, ["low", "lost"])), [["reference", "balance", "against", 1]], { "low:low": 1.8, "high:high": 1.2 }, 0.2],
    [stack(two, on("at", 0.2, ["low", "high"])), [["unsupported", "balance", "against"]], { "low:low": 1.5, "high:high": 1.5 }, 0.25],
    [stack({ low: two.low, high: [bar(open), "at"] }, on("at", 0.2)), [["range", "balance"]], { "low:low": 1.5, "high:high": 1.5 }, 0],
    [stack({ low: [bar({ type: "measured", kg: 3 }), ""] }, on("at", 0)), [["reference", "balance"]], { "low:low": 3 }, 0],
  ] as const) {
    const made = make(part);
    assert.ok(!made.success);
    assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, ...segments.slice(1)]), told);
    holds(made, masses, height);
  }
  const free = make(stack({ low: [bar({ type: "measured", kg: 3 }), ""] }, on("at", 0), null));
  assert.ok(!free.success);
  assert.deepEqual(free.errors.map(({ kind, segments }) => [kind, ...segments.slice(1)]), [["reference", "balance"]]);
});

test("balanceAllocated splits once and divides each group once", async (): Promise<void> => {
  const { balanceAllocated } = await import("./balanceAllocated");
  let firstReads: number = 0;
  let shareReads: number = 0;
  let volumeReads: number = 0;
  const spec = [
    { share: null, volume: 0.2, arm: -0.3, first: true },
    { share: 1, volume: 0.1, arm: -0.1, first: true },
    { share: null, volume: 0.3, arm: 0.2, first: false },
    { share: 2, volume: 0.4, arm: 0.5, first: false },
  ] as const;
  const parts = spec.map((row) => ({
    get share() {
      ++shareReads;
      return row.share;
    },
    get volume() {
      ++volumeReads;
      return row.volume;
    },
    arm: row.arm,
    get first() {
      ++firstReads;
      return row.first;
    },
  }));
  const balanced = balanceAllocated(parts, 10, { kilograms: 2, moment: -0.2 });
  assert.equal(balanced.off, null);
  const total: number = balanced.masses.reduce((s, m) => s + m, 0);
  const moment: number = balanced.masses.reduce((s, m, i) => s + m * spec[i]!.arm, -0.2);
  assert.ok(nclose(total, 10, 1e-12));
  assert.ok(nclose(moment, 0, 1e-12));
  // Single partition pass reads `first` once per part (old code scanned 4 times = 16 reads).
  assert.equal(firstReads, spec.length);
  // Single divideAllocated per group reads `volume` once per part and `share` at most 3 times per part (old code: 2x).
  assert.ok(volumeReads <= spec.length * 2, `volumeReads=${volumeReads}`);
  assert.ok(shareReads <= spec.length * 3, `shareReads=${shareReads}`);
});
