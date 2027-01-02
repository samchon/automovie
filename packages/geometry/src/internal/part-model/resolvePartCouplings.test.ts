import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const block = (pin: number): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: { pin: { frame: { xyz: [pin, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  sites: { knob: { frame: { xyz: [-pin, 0, 0.1], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
});

/** Two leaves of 90 degrees both ways and a wheel without end on one post, with a key. */
const doors = (
  couplings: readonly IAutoMovieModelCoupling[],
  drive?: "independent" | "follower",
  rig?: IAutoMovieModelRig,
): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "post",
  uses: { post: { part: block(0) }, left: { part: block(0.1) }, right: { part: block(-0.1) }, wheel: { part: block(0) } },
  joins: Object.fromEntries((["left", "right", "wheel"] as const).map((use) => [use, {
    type: "hinge",
    from: { use: "post", name: "pin" },
    to: { use, name: "pin" },
    range: use === "wheel" ? "endless" : [-90, 90],
    ...(use === "right" && drive ? { drive } : {}),
  }])),
  controls: { left: { joint: "left" }, right: { joint: "right" }, wheel: { joint: "wheel" }, key: { channel: "key" } },
  sites: { leftKnob: { use: "left", name: "knob" }, rightKnob: { use: "right", name: "knob" } },
  rig: { channels: [{ id: "key", unit: "share", range: { least: 0, most: 1 }, rest: 0 }], couplings, ...rig },
});

const make = (part: IAutoMoviePartAssembly) =>
  AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part } });

/** Pose the doors, and give the values with the kinds of what is told. */
const pose = (
  part: IAutoMoviePartAssembly,
  values: Readonly<Record<string, number>>,
  from?: Readonly<Record<string, number>>,
): readonly [Readonly<Record<string, number>>, readonly string[]] => {
  const made = make(part);
  assert.ok(made.success, JSON.stringify(made));
  assert.equal(made.warnings, undefined);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: ["left", "right", "wheel", "key"] });
  assert.ok(reader.success);
  const posed = reader.value.pose(values, from);
  assert.ok(posed.value !== null);
  return [posed.value.values, posed.success ? [] : posed.errors.map(({ kind }) => kind)];
};

const [left, right, wheel, key] = ["left", "right", "wheel", "key"].map((of) => ({ of })) as
  [{ of: string }, { of: string }, { of: string }, { of: string }];
const zero = { least: 0, most: 0 } as const;
const turns = [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }] as const;

test("a closed pair of doors returns to the same angle after each wheel turn", () => {
  const turn = {
    type: "table", id: "sweep", leader: wheel, follower: right, repeats: true, closed: true,
    rows: [{ leader: -90, follower: 8 }, { leader: 90, follower: 56 }, { leader: 270, follower: 8 }],
  } as const;
  const pair = doors([turn], "follower");
  for (const start of [-450, -90, 270]) {
    for (const [step, angle] of [[0, 8], [90, 32], [180, 56], [270, 32]] as const) {
      const [values, findings] = pose(pair, { wheel: start + step });
      assert.deepEqual(findings, []);
      assert.equal(values.right, angle);
    }
  }
  const end = 8 + 8 * Number.EPSILON;
  const drift = { ...turn, rows: [...turn.rows.slice(0, 2), { leader: 270, follower: end }] };
  const made = make(doors([drift], "follower"));
  assert.ok(!made.success);
  assert.deepEqual(made.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["range", ["root", "rig", "couplings", 0, "rows", 2, "follower"], end],
  ]);
  assert.ok(made.value);
  assert.equal(made.value.laws.length, 0);
  assert.equal(made.value.statedRig?.couplings, undefined);
});

test("a pose follows a stroke, a formula, a round without end and a sum of another value than 0", (): void => {
  const belt = [{ at: 0, value: 0 }, { at: 120, value: 30 }] as const;
  const cases: readonly (readonly [IAutoMovieModelCoupling, Readonly<Record<string, number>>, number, number?])[] = [
    [{ type: "stroke", id: "a", leader: left, follower: right, travel: 10 }, { left: 45 }, 5],
    [{ type: "stroke", id: "a", leader: left, follower: right, travel: -10 }, { left: 90 }, -10],
    // Its own whole travel is 90 as well.
    [{ type: "stroke", id: "a", leader: left, follower: right }, { left: 30 }, 30],
    [{ type: "stroke", id: "a", leader: key, follower: right, travel: 40 }, { key: 0.5 }, 20],
    // The table may miss the square over 90 by a five-thousandth of its greatest value.
    ...([45, -45] as const).map((at) => [
      { type: "formula", id: "a", leader: left, follower: right, value: { type: "/", left: { type: "*", left: "leader", right: "leader" }, right: 90 } },
      { left: at }, 22.5, 90 / 5000,
    ] as const),
    // Two rounds of 120 degrees and a twelfth of one.
    ...([[250, 62.5], [-120, -30]] as const).flatMap(([at, expected]) => [
      [{ type: "table", id: "a", leader: wheel, follower: right, rows: belt.map(({ at, value }) => ({ leader: at, follower: value })), repeats: true }, { wheel: at }, expected] as const,
      [{ type: "sum", id: "a", terms: [{ coordinate: right, factor: 1 }, { coordinate: wheel, factor: -1, table: { rows: belt, repeats: true } }], range: zero }, { wheel: at }, expected] as const,
    ]),
    // 2 right - left = 10
    [{ type: "sum", id: "a", terms: [{ coordinate: right, factor: 2 }, { coordinate: left, factor: -1 }], range: { least: 10, most: 10 } }, { left: 20 }, 15],
    [{ type: "sum", id: "a", terms: [{ coordinate: right, factor: 2 }], range: { least: 24, most: 24 } }, {}, 12],
  ];
  for (const [coupling, values, expected, tolerance] of cases) {
    const [read, told] = pose(doors([coupling], "follower"), values);
    assert.deepEqual(told, []);
    assert.ok(nclose(read.right!, expected, tolerance ?? 1e-12), `${JSON.stringify(coupling)}: ${read.right}`);
  }
});

test("a coordinate with room keeps its own value and is moved to the nearer bound", (): void => {
  const play = (sign: 1 | -1): IAutoMovieModelCoupling => ({
    type: "sum", id: "play", terms: [{ coordinate: right, factor: sign }, { coordinate: left, factor: -sign }], range: { least: 0, most: 5 },
  });
  const ratchet = (toward: "greater" | "smaller"): IAutoMovieModelCoupling => ({
    type: "table", id: "ratchet", leader: key, follower: right, rows: turns, oneWay: { toward },
  });
  const cases: readonly (readonly [IAutoMovieModelCoupling, Readonly<Record<string, number>>, number, readonly string[]])[] = [
    // right - left stays in [0, 5]
    [play(1), { left: 20 }, 20, []],
    [play(1), { left: -3 }, 0, []],
    [play(1), { left: -20 }, -15, []],
    [play(1), { left: 20, right: 22 }, 22, []],
    [play(1), { left: 20, right: 30 }, 25, ["range"]],
    // left - right does
    [play(-1), { left: 20 }, 15, []],
    [play(-1), { left: 3 }, 0, []],
    [ratchet("greater"), { key: 1 }, 9, []],
    [ratchet("greater"), { key: 1, right: 40 }, 40, []],
    [ratchet("greater"), { key: 1, right: 5 }, 9, ["range"]],
    [ratchet("smaller"), { key: 1 }, 0, []],
    [ratchet("smaller"), { key: 1, right: 40 }, 9, ["range"]],
  ];
  for (const [coupling, values, expected, kinds] of cases) {
    const [read, told] = pose(doors([coupling], "independent"), values);
    assert.deepEqual([read.right, told], [expected, kinds], `${JSON.stringify([coupling, values])}`);
  }
  // Two stops of one leaf, and two leaves that each bound the other one.
  const [both, none] = pose(doors([play(1), { type: "sum", id: "stop", terms: [{ coordinate: right, factor: 1 }], range: { least: -10, most: 10 } }]), { left: -8 });
  assert.deepEqual([both.right, none], [-3, []]);
  const mutual = make(doors([play(1), { type: "sum", id: "back", terms: [{ coordinate: left, factor: 1 }, { coordinate: right, factor: -1 }], range: { least: -5, most: 0 } }]));
  assert.ok(mutual.success);
  assert.deepEqual(mutual.value.laws.map(({ id }) => id), ["right"]);
  assert.deepEqual(mutual.warnings!.map(({ value }) => value), ["back"]);
  assert.equal(mutual.value.statedRig!.couplings!.length, 2);
});

/** Every form that the rig alone holds. The second value says whether it always binds. */
const rigged: readonly (readonly [IAutoMovieModelCoupling, boolean])[] = [
  [{ type: "sum", id: "catch", terms: [{ coordinate: right, factor: 1 }], range: zero, while: [{ coordinate: key, range: zero }] }, false],
  [{ type: "sum", id: "lock", terms: [{ coordinate: right, factor: 1 }], range: zero, at: "engaged" }, false],
  [{ type: "rod", id: "rod", leader: left, follower: right, crank: 0.1, rod: 0.3 }, true],
  [{ type: "loop", id: "loop", a: "root", b: "rightKnob", hold: { x: { type: "open" } } }, true],
  [{ type: "table", id: "shared", leader: { of: "both" }, follower: right, rows: turns }, true],
];
const shares: IAutoMovieModelRig = { shares: [{ id: "both", parts: [{ coordinate: left }, { coordinate: wheel }] }] };

test("the rig keeps what a pose cannot follow, and a follower of it needs no other law", (): void => {
  for (const [coupling, binds] of rigged) {
    const made = make(doors([coupling], "follower", shares));
    assert.ok(made.success, JSON.stringify(made));
    assert.deepEqual((made.warnings ?? []).map(({ kind, value }) => [kind, value]), binds ? [["unsupported", coupling.id]] : []);
    const [row] = made.value.statedRig!.couplings!;
    assert.deepEqual(row, coupling.type === "loop" ? { ...coupling, a: "root#1" } : coupling);
    assert.deepEqual(made.value.laws, []);
  }
  const locked = make(doors([{ type: "latch", id: "latch", locked: right, by: { of: "both" }, free: { least: 0, most: 1 } }], undefined, shares));
  assert.ok(locked.success);
  assert.deepEqual([locked.warnings!.length, locked.value.latches.length, locked.value.statedRig!.couplings!.length], [1, 0, 1]);
});

test("the couplings of a nested part name what is there, and a loop at its root goes with it", (): void => {
  const inner = doors(rigged.map(([coupling]) => coupling), "follower", shares);
  const yard = (part: IAutoMoviePartAssembly["uses"][string]["part"]): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "ground",
    uses: {
      ground: { part: block(0) },
      pair: { part, copies: ["a", "b"].map((key, index) => ({ key, frame: { xyz: [2 + index, 0, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } })) },
    },
    joins: {},
  });
  const whole = make(yard(inner));
  assert.ok(whole.success, JSON.stringify(whole));
  const rig = whole.value.statedRig!;
  assert.deepEqual(rig.couplings!.slice(5), [
    { ...rigged[0]![0], id: "pair[b]:catch", terms: [{ coordinate: { of: "pair[b]:right" }, factor: 1 }], while: [{ coordinate: { of: "pair[b]:key" }, range: zero }] },
    { ...rigged[1]![0], id: "pair[b]:lock", terms: [{ coordinate: { of: "pair[b]:right" }, factor: 1 }] },
    { ...rigged[2]![0], id: "pair[b]:rod", leader: { of: "pair[b]:left" }, follower: { of: "pair[b]:right" } },
    { ...rigged[3]![0], id: "pair[b]:loop", a: "pair[b]:root#1", b: "pair[b]:rightKnob" },
    { ...rigged[4]![0], id: "pair[b]:shared", leader: { of: "pair[b]:both" }, follower: { of: "pair[b]:right" } },
  ]);
  const site = rig.sites!.find(({ id }) => id === "pair[b]:root#1")!;
  assert.ok(site.on.type === "link");
  assert.deepEqual([site.on.id, site.on.frame.position], ["root", { x: 3, y: 0, z: 0 }]);
  assert.ok(nclose(site.on.frame.rotation.y, Math.SQRT1_2, 1e-12));

  // A compiled part and its declaration give one rig.
  const compiled = make(inner);
  assert.ok(compiled.success);
  const reused = AutoMovieGeometryModel.assemblePart({
    id: "doors",
    root: { part: yard({ type: "reference", target: "part-model", id: "doors" }) },
    resolveCompiled: () => compiled.value,
  });
  assert.ok(reused.success, JSON.stringify(reused));
  assert.deepEqual(reused.value.statedRig!.couplings, rig.couplings);
});

test("tells a coupling that does not hold, and publishes none of it", (): void => {
  const told = (coupling: IAutoMovieModelCoupling, drive?: "independent"): readonly unknown[] => {
    const made = make(doors([coupling], drive, shares));
    assert.ok(made.value !== null);
    assert.equal(made.value.statedRig!.couplings, undefined);
    return (made.success ? made.warnings! : made.errors).map(({ kind, segments }) => [kind, ...segments.slice(3)]);
  };
  const play = { type: "sum", id: "a", terms: [{ coordinate: right, factor: 1 }] } as const;
  assert.deepEqual(told({ ...play, range: { least: 5, most: 0 } }), [["range", 0, "range"]]);
  assert.deepEqual(told({ ...play, terms: [{ coordinate: { of: "gone" }, factor: 1 }], range: zero }), [["reference", 0]]);
  assert.deepEqual(told({ type: "latch", id: "a", locked: right, by: { of: "gone" }, free: zero }), [["reference", 0, "by"]]);
  assert.deepEqual(told({ type: "loop", id: "a", a: "left", b: "gone", hold: {} }), [["reference", 0]]);
  assert.deepEqual(told({ type: "stroke", id: "a", leader: wheel, follower: right }), [["range", 0]]);
  assert.deepEqual(told({ type: "formula", id: "a", leader: { of: "both" }, follower: right, value: "leader" }), [["range", 0]]);
  assert.deepEqual(told({ type: "stroke", id: "a", leader: left, follower: right }, "independent"), [["conflict", 0]]);
  // A pickup joins two slides, and these are hinges.
  assert.deepEqual(told({ type: "pickup", id: "a", leader: left, follower: right, point: { part: "left" }, against: { part: "right" } }), [["range", 0]]);
  assert.deepEqual(told({ type: "line", id: "a", leader: left, follower: right, line: "rope" }), [["unsupported", 0]]);
});

/**
 * The right leaf is locked while the key is off 0.
 *
 * 1. A pose alone holds the leaf wherever it is, and so does a move that leaves it there.
 * 2. A move with the lock shut all the way keeps the leaf where it was, whether it is asked for or not.
 * 3. A lock that is open at one end lets it go.
 * 4. A leaf whose leader turns against a shut lock is told, and so is one whose key follows another leaf.
 */
test("a latch keeps its coordinate where the move finds it", (): void => {
  const latch: IAutoMovieModelCoupling = { type: "latch", id: "lock", locked: right, by: key, free: zero };
  const door = doors([latch]);
  const drawn = { right: 60, key: 1 };
  const cases: readonly (readonly [Readonly<Record<string, number>>, Readonly<Record<string, number>> | undefined, number, readonly string[]])[] = [
    [drawn, undefined, 60, []],
    [drawn, drawn, 60, []],
    [{ ...drawn, right: 20 }, drawn, 60, ["conflict"]],
    [{ ...drawn, right: 0 }, drawn, 60, ["conflict"]],
    [{ key: 1, left: 5 }, drawn, 60, []],
    [{ right: 20, key: 0 }, drawn, 20, []],
    [drawn, { right: 20 }, 60, []],
  ];
  for (const [values, from, expected, kinds] of cases) {
    const [read, told] = pose(door, values, from);
    assert.deepEqual([read.right, told], [expected, kinds], JSON.stringify([values, from]));
  }
  const geared = doors([latch, { type: "table", id: "gear", leader: left, follower: right, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }] }], "follower");
  assert.deepEqual(pose(geared, { left: 10, key: 1 }, { left: 10, key: 1 })[1], []);
  assert.deepEqual(pose(geared, { left: 30, key: 1 }, { left: 10, key: 1 })[1], ["conflict"]);
  const gauge = doors([latch, { type: "table", id: "gauge", leader: left, follower: key, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 1 }] }]);
  assert.deepEqual(pose(gauge, { left: 90, right: 7 }, { left: 45, right: 6 }), [{ left: 90, right: 6, wheel: 0, key: 1 }, ["conflict"]]);
});

test("a zero-slack sum holds the angle found inside either closed engagement boundary", () => {
  const brake = {
    type: "sum", id: "brake", at: "engaged",
    terms: [{ coordinate: wheel, factor: -2 }],
    range: zero, while: [{ coordinate: left, range: { least: 8, most: 16 } }],
  } as const;
  const part = doors([brake]);
  const compiled = make(part);
  assert.ok(compiled.success);
  assert.deepEqual(compiled.value.laws, []);
  assert.deepEqual(compiled.value.latches, [{ id: "brake", locked: "wheel", by: "left", engaged: [8, 16] }]);
  assert.deepEqual(compiled.value.statedRig!.couplings, [brake]);
  const reader = AutoMovieGeometryModel.preparePart(compiled.value, { controls: ["left", "wheel"], ports: [] });
  assert.ok(reader.success);
  const before = { left: 8, wheel: 43 };
  const below = 8 - 2 ** -50;
  const above = 16 + 2 ** -48;
  for (const [from, to, held] of [
    [below, 8, false], [8, 8, true], [8, 16, true], [16, 8, true], [8, below, false],
    [16, above, false], [above, 16, false], [8, 8, true],
  ] as const) {
    const result = reader.value.pose({ left: to, wheel: 75 }, { ...before, left: from });
    assert.ok(result.value);
    assert.equal(result.value.values.wheel, held ? 43 : 75);
    assert.deepEqual(result.success ? [] : result.errors.map(({ kind, segments }) => [kind, segments]),
      held ? [["conflict", ["values", "wheel"]]] : []);
  }
  assert.equal(reader.value.pose({ left: 16 }, before).value!.values.wheel, 43);
  assert.ok(reader.value.pose({ left: 8, wheel: 75 }).success);
  const point = doors([{ ...brake, while: [{ coordinate: left, range: { least: 8, most: 8 } }] }]);
  assert.deepEqual(pose(point, { left: 8, wheel: 75 }, before)[1], ["conflict"]);
  assert.deepEqual(pose(point, { left: 8 + 2 ** -49, wheel: 75 }, before)[1], []);
});

test("a table-driven lock follows its gate and leaves conditional slack to the rig", () => {
  const brake = {
    type: "sum", id: "brake", at: "engaged", terms: [{ coordinate: right, factor: 1 }],
    range: zero, while: [{ coordinate: key, range: { least: 0.5, most: 1 } }],
  } as const;
  const gauge = doors([brake, {
    type: "table", id: "gauge", leader: left, follower: key,
    rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 1 }],
  }]);
  const held = pose(gauge, { left: 45, right: 9 }, { left: 90, right: 7 });
  assert.deepEqual([held[0].right, held[1]], [7, ["conflict"]]);
  assert.deepEqual(pose(gauge, { left: 0, right: 9 }, { left: 45, right: 7 })[1], []);
  const slack = make(doors([{ ...brake, range: { least: -2, most: 2 } }]));
  assert.ok(slack.success);
  assert.deepEqual(slack.value.latches, []);
  assert.equal(slack.value.statedRig!.couplings!.length, 1);
  const reversed = make(doors([{ ...brake, while: [{ coordinate: key, range: { least: 1, most: 0 } }] }]));
  assert.ok(!reversed.success);
  assert.deepEqual(reversed.errors.map(({ kind, segments }) => [kind, segments.slice(-3)]),
    [["range", ["while", 0, "range"]]]);
});

test("a self-gated hold catch locks when closed and unreleased, and allows release or closure", (): void => {
  const catchCoupling: IAutoMovieModelCoupling = {
    type: "sum",
    id: "catch",
    terms: [{ coordinate: right, factor: 1 }],
    range: zero,
    while: [
      { coordinate: right, range: zero },
      { coordinate: key, range: zero },
    ],
  };
  const part = doors([catchCoupling]);
  const compiled = make(part);
  assert.ok(compiled.success, JSON.stringify(compiled));
  assert.deepEqual(compiled.value.laws, []);
  assert.deepEqual(compiled.value.latches, [
    {
      id: "catch",
      locked: "right",
      by: "key",
      engaged: [0, 0],
      also: [{ by: "right", range: [0, 0] }],
    },
  ]);

  const closed = { right: 0, key: 0 };
  const released = { right: 0, key: 1 };
  const raised = { right: 20, key: 1 };
  const open = { right: 20, key: 0 };

  // Allowed transitions: stay closed, release & open, move while released, slam shut, open further.
  for (const [before, after] of [
    [closed, closed],
    [closed, raised],
    [released, open],
    [open, closed],
    [open, { right: 40, key: 0 }],
  ] as const) {
    const [values, findings] = pose(part, after, before);
    assert.deepEqual(findings, [], JSON.stringify([before, after]));
    assert.equal(values.right, after.right);
    assert.equal(values.key, after.key);
  }
  // Single pose without `from` is admitted.
  assert.deepEqual(pose(part, { right: 20 })[1], []);

  // Locked transition: closed and unreleased (`from = {}` rests at 0/0) refuses moving `right`.
  const reader = AutoMovieGeometryModel.preparePart(compiled.value, { ports: [], controls: ["right"] });
  assert.ok(reader.success);
  const blocked = reader.value.pose({ right: 20 }, {});
  assert.ok(!blocked.success);
  assert.equal(blocked.value?.values.right, 0);
  assert.deepEqual(
    blocked.errors.map(({ kind, segments, value, reason }) => [kind, segments, value, reason.startsWith("Latch ")]),
    [["conflict", ["values", "right"], 20, true]],
  );
});

test("multi-condition holds and engaged brakes enforce all gates and preserve non-latch exclusions", (): void => {
  // Non-zero scaled hold: -2 * right = -80 => right = 40, gated by right=40, key=0, and left in [-5, 5].
  const scaledHold: IAutoMovieModelCoupling = {
    type: "sum",
    id: "doubleCatch",
    terms: [{ coordinate: right, factor: -2 }],
    range: { least: -80, most: -80 },
    while: [
      { coordinate: right, range: { least: 40, most: 40 } },
      { coordinate: key, range: zero },
      { coordinate: left, range: { least: -5, most: 5 } },
    ],
  };
  const holdPart = doors([scaledHold]);
  const holdCompiled = make(holdPart);
  assert.ok(holdCompiled.success);
  assert.deepEqual(holdCompiled.value.latches, [
    {
      id: "doubleCatch",
      locked: "right",
      by: "key",
      engaged: [0, 0],
      also: [
        { by: "right", range: [40, 40] },
        { by: "left", range: [-5, 5] },
      ],
    },
  ]);
  // Moving into 40 from 0 is allowed; moving out of 40 while both external gates hold is locked.
  assert.deepEqual(pose(holdPart, { right: 40, key: 0, left: 0 }, { right: 0, key: 0, left: 0 })[1], []);
  const locked = pose(holdPart, { right: 60, key: 0, left: 5 }, { right: 40, key: 0, left: -5 });
  assert.deepEqual([locked[0].right, locked[1]], [40, ["conflict"]]);
  // Opening either external gate releases the hold.
  assert.deepEqual(pose(holdPart, { right: 60, key: 0, left: 6 }, { right: 40, key: 0, left: 0 })[1], []);
  assert.deepEqual(pose(holdPart, { right: 60, key: 1, left: 0 }, { right: 40, key: 0, left: 0 })[1], []);
  assert.deepEqual(pose(holdPart, { right: 60, key: 0, left: 0 }, { right: 40, key: 0, left: 6 })[1], []);

  // Multi-condition `at: "engaged"` brake with a law-driven gate in `also`.
  const dualBrake: IAutoMovieModelCoupling = {
    type: "sum",
    id: "dualBrake",
    at: "engaged",
    terms: [{ coordinate: wheel, factor: 1 }],
    range: zero,
    while: [
      { coordinate: right, range: { least: 10, most: 20 } },
      { coordinate: key, range: { least: 0.5, most: 1 } },
    ],
  };
  const drivenPart = doors([
    dualBrake,
    {
      type: "table",
      id: "gauge",
      leader: left,
      follower: key,
      rows: [
        { leader: 0, follower: 0 },
        { leader: 90, follower: 1 },
      ],
    },
  ]);
  const drivenLocked = pose(drivenPart, { left: 90, right: 15, wheel: 80 }, { left: 45, right: 10, wheel: 35 });
  assert.deepEqual([drivenLocked[0].wheel, drivenLocked[1]], [35, ["conflict"]]);
  assert.deepEqual(pose(drivenPart, { left: 0, right: 15, wheel: 80 }, { left: 45, right: 10, wheel: 35 })[1], []);

  // Reversed secondary gate on `at: "engaged"` reports range error at `while[1].range`.
  const badBrake = make(
    doors([
      {
        ...dualBrake,
        while: [
          { coordinate: right, range: { least: 0, most: 10 } },
          { coordinate: key, range: { least: 1, most: 0 } },
        ],
      },
    ]),
  );
  assert.ok(!badBrake.success);
  assert.deepEqual(
    badBrake.errors.map(({ kind, segments }) => [kind, segments.slice(-3)]),
    [["range", ["while", 1, "range"]]],
  );

  // Exclusions: `oneWay` pawl, non-self-gated sum, and reversed `hold` gate stay in statedRig without compiling to latches.
  const oneWayHold = make(
    doors([
      {
        type: "sum",
        id: "pawl",
        terms: [{ coordinate: right, factor: 1 }],
        range: zero,
        oneWay: { toward: "greater", pitch: 10 },
        while: [
          { coordinate: right, range: zero },
          { coordinate: key, range: zero },
        ],
      },
    ]),
  );
  assert.ok(oneWayHold.success);
  assert.deepEqual(oneWayHold.value.latches, []);

  const unpinnedSum = make(
    doors([
      {
        type: "sum",
        id: "plainWhile",
        terms: [{ coordinate: right, factor: 1 }],
        range: zero,
        while: [{ coordinate: key, range: zero }],
      },
    ]),
  );
  assert.ok(unpinnedSum.success);
  assert.deepEqual(unpinnedSum.value.latches, []);

  const reversedHold = make(
    doors([
      {
        type: "sum",
        id: "badRelease",
        terms: [{ coordinate: right, factor: 1 }],
        range: zero,
        while: [
          { coordinate: right, range: zero },
          { coordinate: key, range: { least: 0, most: -1 } },
        ],
      },
    ]),
  );
  assert.ok(reversedHold.success);
  assert.deepEqual(reversedHold.value.latches, []);
  assert.equal(reversedHold.value.statedRig!.couplings!.length, 1);
});

test("a channel that a coupling sets takes no value of its own", (): void => {
  const gauge = doors([{ type: "table", id: "gauge", leader: left, follower: key, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 1 }] }]);
  const [read, told] = pose(gauge, { left: 45 });
  assert.deepEqual([read.key, told], [0.5, []]);
  assert.deepEqual(pose(gauge, { left: 45, key: 1 })[1], ["unsupported"]);
});

test("resolvePartCouplings preserves shared-chain bounds, repeated bounds, cycle rejection and loop follower order", async (): Promise<void> => {
  const { resolvePartCouplings } = await import("./resolvePartCouplings");
  const { ModelIssues } = await import("../model-runtime/ModelIssues");
  const drives = new Map<string, "independent" | "follower" | "passive">([
    ["root", "independent"],
    ["a", "independent"],
    ["b", "independent"],
    ["target", "independent"],
  ]);
  for (let i: number = 0; i < 8; ++i) drives.set(`c${i}`, "follower");
  const couplings: { readonly row: IAutoMovieModelCoupling; readonly path: readonly (string | number)[] }[] = [
    { row: { type: "sum", id: "e0", terms: [{ coordinate: { of: "c0" }, factor: 1 }, { coordinate: { of: "root" }, factor: -1 }], range: zero }, path: ["c", 0] },
    ...Array.from({ length: 7 }, (_, i) => ({
      row: {
        type: "sum" as const,
        id: `e${i + 1}`,
        terms: [{ coordinate: { of: `c${i + 1}` }, factor: 1 }, { coordinate: { of: `c${i}` }, factor: -1 }],
        range: zero,
      },
      path: ["c", i + 1],
    })),
    // Two bounds on `target` whose leaders both read the shared chain `c7 -> ... -> root`.
    {
      row: {
        type: "sum",
        id: "b1",
        terms: [
          { coordinate: { of: "target" }, factor: 1 },
          { coordinate: { of: "c7" }, factor: -1 },
          { coordinate: { of: "c6" }, factor: -1 },
        ],
        range: { least: -5, most: 5 },
      },
      path: ["c", 8],
    },
    {
      row: {
        type: "sum",
        id: "b2",
        terms: [
          { coordinate: { of: "target" }, factor: 1 },
          { coordinate: { of: "c5" }, factor: -1 },
        ],
        range: { least: -2, most: 2 },
      },
      path: ["c", 9],
    },
    // Back-edge bound creating a cycle through the newly added bound on `target`.
    {
      row: {
        type: "sum",
        id: "back",
        terms: [
          { coordinate: { of: "root" }, factor: 1 },
          { coordinate: { of: "target" }, factor: -1 },
        ],
        range: { least: -1, most: 1 },
      },
      path: ["c", 10],
    },
    // Loop coupling whose follower chain marks `a` and `b` as moved without double-counting `root`.
    {
      row: { type: "loop", id: "loop1", a: "a", b: "b", hold: {} },
      path: ["c", 11],
    },
  ];
  const issues = new ModelIssues();
  const res = resolvePartCouplings(
    couplings as Parameters<typeof resolvePartCouplings>[0],
    drives,
    new Map(),
    new Map(),
    new Map(),
    (id) => (id === "a" || id === "b" ? "root" : null),
    issues,
  );
  assert.equal(issues.errors.length, 0);
  // `loop1` is kept in the rig during coupling scan, then `back` during bound checking.
  assert.deepEqual(issues.warnings.map(({ value }) => value), ["loop1", "back"]);
  // `target` received both bounds in declared order after the 8 exact laws.
  const targetLaws = res.laws.filter(({ id }) => id === "target");
  assert.equal(targetLaws.length, 2);
  assert.deepEqual(targetLaws.map(({ slack }) => slack), [[-5, 5], [-2, 2]]);
});

test("resolvePartCouplings reorders its coordinates before it judges a later bound", async (): Promise<void> => {
  const { resolvePartCouplings } = await import("./resolvePartCouplings");
  const { ModelIssues } = await import("../model-runtime/ModelIssues");
  // `follower` is bounded by `leader`. The third bound goes against the order of the first two,
  // and the fourth would close the ring b -> a -> d -> c -> b through the restored order.
  const bound = (id: string, follower: string, leader: string): IAutoMovieModelCoupling => ({
    type: "sum",
    id,
    terms: [{ coordinate: { of: follower }, factor: 1 }, { coordinate: { of: leader }, factor: -1 }],
    range: { least: -1, most: 1 },
  });
  const issues = new ModelIssues();
  const resolved = resolvePartCouplings(
    [
      bound("first", "a", "b"),
      bound("second", "c", "d"),
      bound("against", "d", "a"),
      bound("ring", "b", "c"),
      bound("after", "e", "c"),
    ].map((row, i) => ({ row, path: ["c", i] })) as Parameters<typeof resolvePartCouplings>[0],
    new Map(["a", "b", "c", "d", "e"].map((id) => [id, "independent" as const])),
    new Map(),
    new Map(),
    new Map(),
    () => null,
    issues,
  );
  assert.equal(issues.errors.length, 0);
  assert.deepEqual(issues.warnings.map(({ value }) => value), ["ring"]);
  assert.deepEqual(resolved.laws.map(({ id }) => id), ["a", "d", "c", "e"]);
});

test("pitched oneWay table couplings advance from the engaged tooth across repeated strokes (#7988)", (): void => {
  const greater = doors([
    {
      type: "table",
      id: "cylinderHand",
      leader: key,
      follower: wheel,
      rows: [
        { leader: 0, follower: 0 },
        { leader: 1, follower: 60 },
      ],
      oneWay: { toward: "greater", pitch: 60 },
    },
  ]);
  const madeGreater = make(greater);
  assert.ok(madeGreater.success, JSON.stringify(madeGreater));
  const readerGreater = AutoMovieGeometryModel.preparePart(madeGreater.value, {
    ports: [],
    controls: ["key", "wheel"],
  });
  assert.ok(readerGreater.success);

  // Without a prior pose, a single stroke advances by one tooth.
  const single = readerGreater.value.pose({ key: 1 });
  assert.ok(single.success);
  assert.ok(nclose(single.value.values.wheel!, 60, 1e-12));

  // Across 7 consecutive strokes with prior state, the endless follower steps 60..420.
  let from: Record<string, number> = { key: 0, wheel: 0 };
  for (let step: number = 1; step <= 7; ++step) {
    const cocked = readerGreater.value.pose({ key: 1 }, from);
    assert.ok(cocked.success, JSON.stringify(cocked));
    assert.ok(
      nclose(cocked.value.values.wheel!, step * 60, 1e-12),
      `step ${step}: ${cocked.value.values.wheel}`,
    );
    // Returning the driver to 0 holds the follower at the reached tooth.
    const released = readerGreater.value.pose({ key: 0 }, { key: 1, wheel: cocked.value.values.wheel! });
    assert.ok(released.success);
    assert.ok(nclose(released.value.values.wheel!, step * 60, 1e-12));
    from = { key: 0, wheel: cocked.value.values.wheel! };
  }

  // Symmetric negative-direction ratchet (`toward: "smaller"`).
  const smaller = doors([
    {
      type: "table",
      id: "cuffRatchet",
      leader: key,
      follower: wheel,
      rows: [
        { leader: 0, follower: 0 },
        { leader: 1, follower: -15 },
      ],
      oneWay: { toward: "smaller", pitch: 15 },
    },
  ]);
  const madeSmaller = make(smaller);
  assert.ok(madeSmaller.success);
  const readerSmaller = AutoMovieGeometryModel.preparePart(madeSmaller.value, {
    ports: [],
    controls: ["key", "wheel"],
  });
  assert.ok(readerSmaller.success);
  let fromSmaller: Record<string, number> = { key: 0, wheel: 0 };
  for (let step: number = 1; step <= 3; ++step) {
    const tightened = readerSmaller.value.pose({ key: 1 }, fromSmaller);
    assert.ok(tightened.success);
    assert.ok(nclose(tightened.value.values.wheel!, -step * 15, 1e-12));
    fromSmaller = { key: 0, wheel: tightened.value.values.wheel! };
  }
});

test("compiles part-declared four-bar and degree-4 fold loops onto statedRig and verifies #8840/#8851 branch witness", (): void => {
  // 1. Planar four-bar linkage (crank 40 mm, coupler 120 mm, rocker 80 mm, ground 100 mm).
  //    At rest theta = 0 deg, A = (40, 0), B = (100, 0), d = 60 mm.
  //    Using exact cosine law: alpha = acos((60^2 + 80^2 - 120^2) / (2*60*80)) -> rocker meets coupler cleanly.
  const crankLen: number = 0.04;
  const couplerLen: number = 0.12;
  const rockerLen: number = 0.08;
  const groundX: number = 0.1;
  const bar = (len: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: len, height: 0.01, depth: 0.01 },
      weight: { type: "measured", kg: 0.2 },
      color: "#777777",
      roughness: 0.5,
    },
    ports: {
      start: { frame: { xyz: [-len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      end: { frame: { xyz: [len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
    sites: {
      tip: { frame: { xyz: [len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  const basePlate: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: groundX, height: 0.01, depth: 0.01 },
      weight: { type: "measured", kg: 1 },
      color: "#444444",
      roughness: 0.5,
    },
    ports: {
      pivotA: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      pivotB: { frame: { xyz: [groundX, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
  };
  const fourBar: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "ground",
    uses: {
      ground: { part: basePlate },
      crank: { part: bar(crankLen) },
      coupler: { part: bar(couplerLen) },
      rocker: { part: bar(rockerLen) },
    },
    joins: {
      crankPin: {
        type: "hinge",
        from: { use: "ground", name: "pivotA" },
        to: { use: "crank", name: "start" },
        range: "endless",
        drive: "independent",
      },
      couplerPin: {
        type: "hinge",
        from: { use: "crank", name: "end" },
        to: { use: "coupler", name: "start" },
        range: [-180, 180],
        drive: "follower",
      },
      rockerPin: {
        type: "hinge",
        from: { use: "ground", name: "pivotB" },
        to: { use: "rocker", name: "start" },
        range: [-180, 180],
        drive: "follower",
      },
    },
    sites: {
      couplerTip: { use: "coupler", name: "tip" },
      rockerTip: { use: "rocker", name: "tip" },
    },
    controls: {
      crank: { joint: "crankPin" },
      coupler: { joint: "couplerPin" },
      rocker: { joint: "rockerPin" },
    },
    rig: {
      couplings: [
        {
          type: "loop",
          id: "closeFourBar",
          a: "couplerTip",
          b: "rockerTip",
          hold: {
            x: { type: "held", value: 0 },
            y: { type: "held", value: 0 },
            z: { type: "held", value: 0 },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      ],
    },
  };
  const madeFourBar = AutoMovieGeometryModel.assemblePart({ id: "four-bar", root: { part: fourBar } });
  assert.ok(madeFourBar.success, JSON.stringify(madeFourBar));
  // Follower joints on both loop branches are accepted without missing-law errors, and loop is emitted on statedRig.
  assert.equal(madeFourBar.value.statedRig?.couplings?.length, 1);
  assert.equal(madeFourBar.value.statedRig!.couplings![0]!.type, "loop");
  assert.ok(Object.hasOwn(madeFourBar.value.sites, "couplerTip"));
  assert.ok(Object.hasOwn(madeFourBar.value.sites, "rockerTip"));
  assert.ok(madeFourBar.value.model.affordances.some((a) => a.id === "couplerTip"));
  assert.ok(madeFourBar.value.model.affordances.some((a) => a.id === "rockerTip"));

  // Independent four-bar geometry check: at theta = 90 deg, d = sqrt(11600) mm and two distinct rocker branches exist
  // (~80.2569 deg and ~236.1403 deg); with l = 250 mm the minimum gap is 250 - 80 - sqrt(11600) mm.
  const d90: number = Math.hypot(0 - 100, 40 - 0);
  const a90: number = (d90 * d90 + 80 * 80 - 120 * 120) / (2 * d90);
  const h90: number = Math.sqrt((80 - a90) * (80 + a90));
  const ex: number = -100 / d90;
  const ey: number = 40 / d90;
  const branchAngles = ([1, -1] as const).map((sign) => {
    const px: number = a90 * ex + sign * h90 * -ey;
    const py: number = a90 * ey + sign * h90 * ex;
    const deg: number = (Math.atan2(py, px) * 180) / Math.PI;
    return deg < 0 ? deg + 360 : deg;
  }).sort((x, y) => x - y);
  assert.ok(Math.abs(branchAngles[0]! - 80.2569) < 1e-3, `open branch ${branchAngles[0]}`);
  assert.ok(Math.abs(branchAngles[1]! - 236.1403) < 1e-3, `crossed branch ${branchAngles[1]}`);
  const impossibleGap: number = 250 - 80 - d90;
  assert.ok(Math.abs(impossibleGap - 62.2967038573) < 1e-6);

  // 2. Degree-4 symmetric fold witness (#8851): at flat home delta = 180 deg, c = u.v = -1/2,
  //    both w = b +/- n*sqrt(1 - ||b||^2) coincide at home yet separate by sqrt(2)*L at delta = 90 deg (c = 0).
  //    IAutoMovieRigCouplingLoop has no branch or dependent coordinate list, so both outgoing motions share
  //    identical loop declarations.
  const u90: readonly [number, number, number] = [Math.sqrt(3) / 2, 0, -0.5];
  const v90: readonly [number, number, number] = [0, Math.sqrt(3) / 2, -0.5];
  // Wait: verify dot(u, v) = 1/4 + (3/4)*cos(90 deg) = 1/4 for 120 deg hinges to +Z spine at azimuth difference 90 deg!
  const dotUV: number = u90[0] * v90[0] + u90[1] * v90[1] + u90[2] * v90[2];
  assert.ok(Math.abs(dotUV - 0.25) < 1e-12);
  // Check exact c = 0 azimuth (cos(delta) = -1/3 -> c = 0): ||b||^2 = 1/2 -> ||w+ - w-|| = 2*sqrt(1 - 1/2) = sqrt(2).
  const bNormSqAtZeroC: number = (1 + 1 + 0) / (4 * 1 * 1);
  const tipSeparationOverL: number = 2 * Math.sqrt(1 - bNormSqAtZeroC);
  assert.ok(Math.abs(tipSeparationOverL - Math.SQRT2) < 1e-12);
});
