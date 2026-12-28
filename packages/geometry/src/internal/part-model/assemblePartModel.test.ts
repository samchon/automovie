import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

const block = (
  ports: Readonly<Record<string, IAutoMoviePartPort>>,
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports,
});

/** Two leaves that turn on one post, with what is stated for their rig. */
const doors = (
  rig: IAutoMovieModelRig,
  drive: "independent" | "follower" = "independent",
): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "post",
  uses: {
    post: { part: block({ west: port(-0.1, 0, 0), east: port(0.1, 0, 0) }) },
    left: { part: block({ pin: port(0.1, 0, 0) }) },
    right: { part: block({ pin: port(-0.1, 0, 0) }) },
  },
  joins: {
    left: {
      type: "hinge",
      from: { use: "post", name: "west" },
      to: { use: "left", name: "pin" },
      range: [-90, 90],
    },
    right: {
      type: "hinge",
      from: { use: "post", name: "east" },
      to: { use: "right", name: "pin" },
      range: [-90, 90],
      drive,
    },
  },
  controls: { left: { joint: "left" }, right: { joint: "right" } },
  rig,
});

const zero = { least: 0, most: 0 } as const;

/** One entry of every form that an assembly may state for its rig. */
const everything: IAutoMovieModelRig = {
  channels: [{ id: "key", unit: "share", range: { least: 0, most: 1 }, rest: 0, speed: 2, tolerance: 0.01 }],
  shares: [{ id: "both", parts: [{ coordinate: { of: "left" } }, { coordinate: { of: "right" } }] }],
  carriers: [{ link: "left", ends: [] }],
  symmetries: [{
    id: "mirror",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: [{ from: "left", to: "right" }, { from: "right", to: "left" }],
    values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }],
  }],
  loose: [{ type: "joints", id: "leaves", joints: ["left", "right"] }],
  relations: [{ type: "covered", id: "shut", of: "left", on: "right", tolerance: 0.001 }],
  materials: [{ id: "brass", friction: 0.4 }],
  sounds: [{ id: "creak", values: [] }],
  coordinates: [{ coordinate: { of: "left" }, stiffness: 3, damping: 1 }],
  couplings: [
    // A catch that holds the leaf shut until the key turns.
    {
      type: "sum", id: "catch", terms: [{ coordinate: { of: "left" }, factor: 1 }], range: zero,
      while: [{ coordinate: { of: "left" }, range: zero }, { coordinate: { of: "key" }, range: zero }],
    },
    { type: "sum", id: "lock", terms: [{ coordinate: { of: "left" }, factor: 1 }], range: zero, at: "engaged" },
    { type: "sum", id: "play", terms: [{ coordinate: { of: "left" }, factor: 1 }, { coordinate: { of: "right" }, factor: -1 }], range: { least: 0, most: 5 } },
    { type: "table", id: "ratchet", leader: { of: "key" }, follower: { of: "left" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }], oneWay: { toward: "greater" } },
    { type: "table", id: "belt", leader: { of: "key" }, follower: { of: "left" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }], repeats: true },
    { type: "table", id: "axis", leader: { of: "key" }, follower: { of: "left", axis: "y" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }] },
    { type: "rod", id: "rod", leader: { of: "left" }, follower: { of: "right" }, crank: 0.1, rod: 0.3 },
    { type: "stroke", id: "stroke", leader: { of: "left" }, follower: { of: "right" }, travel: 10 },
    { type: "formula", id: "formula", leader: { of: "left" }, follower: { of: "right" }, value: "leader" },
    { type: "linkage", id: "linkage", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, against: { part: "right" } },
    { type: "line", id: "line", leader: { of: "left" }, follower: { of: "right" }, line: "rope" },
    { type: "passing", id: "passing", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, plane: { part: null }, over: 0.1 },
    { type: "pickup", id: "pickup", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, against: { part: "right" } },
  ],
  sites: [{ id: "knob", at: { part: "left" } }],
  ends: [{ id: "hand", from: "left", site: "knob" }],
};

test("publishes every entry of a stated rig or tells it where it stands", (): void => {
  const missing: string[] = [];
  let entries: number = 0;
  for (const nested of [false, true]) {
    const own: IAutoMoviePartAssembly = doors(everything);
    const made = AutoMovieGeometryModel.assemblePart({
      id: "doors",
      root: { part: nested ? { type: "assembly", base: "inner", uses: { inner: { part: own } }, joins: {} } : own },
    });
    assert.ok(made.value !== null);
    const stated: Readonly<Record<string, unknown>> = { ...made.value.statedRig };
    const findings = [...(made.success ? [] : made.errors), ...(made.warnings ?? [])];
    for (const [member, rows] of Object.entries(everything))
      for (const [index, row] of (rows as readonly object[]).entries()) {
        entries += 1;
        const at: string = JSON.stringify(["rig", member, index]).slice(1, -1);
        const told: boolean = findings.some(({ segments }) => `${JSON.stringify(segments).slice(0, -1)},`.includes(`,${at},`));
        // A nested name is its own one behind the name of its use.
        const names: readonly string[] = [(row as { readonly id?: string }).id ?? "left"].flatMap((id) => [`"${id}"`, `:${id}"`]);
        const kept: boolean = JSON.stringify(stated[member] ?? []).match(/"(?:id|of|link)":"[^"]*"/g)
          ?.some((name) => names.some((end) => name.endsWith(end))) ?? false;
        if (!told && !kept) missing.push(`${nested ? "nested " : ""}${member}.${index}`);
      }
  }
  assert.equal(entries, 2 * 24);
  assert.deepEqual(missing, []);
});

/** The doors with a knob on each leaf, which they publish. */
const knobbed = (rig: IAutoMovieModelRig): IAutoMoviePartAssembly => {
  const plain: IAutoMoviePartAssembly = doors(rig);
  const leaf = (pin: number): IAutoMoviePartLeaf => ({
    ...block({ pin: port(pin, 0, 0) }),
    sites: {
      knob: {
        frame: { xyz: [-pin / 2, 0, 0.1], xyzw: [0, 0, 0, 1] },
        surface: { type: "rectangle", width: 0.04, depth: 0.02 },
        holds: { x: { type: "open" } },
        material: "brass",
      },
    },
  });
  return {
    ...plain,
    uses: { ...plain.uses, left: { part: leaf(0.1) }, right: { part: leaf(-0.1) } },
    sites: { leftKnob: { use: "left", name: "knob" }, rightKnob: { use: "right", name: "knob" } },
  };
};

const paired: IAutoMovieModelRig = {
  shares: [{ id: "both", parts: [{ coordinate: { of: "left" } }, { coordinate: { of: "right" } }] }],
  symmetries: [{
    id: "mirror",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: [{ from: "left", to: "right" }, { from: "leftKnob", to: "rightKnob" }, { from: "leftHand", to: "rightHand" }],
    values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }],
    preferred: ["rightKnob"],
  }],
  loose: [
    { type: "joints", id: "leaves", joints: ["left", "right"] },
    {
      type: "cord", id: "rope", closed: false, radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0, material: "brass",
      rest: new Float64Array([0, 0, 0, 1, 0, 0]), fixed: [{ link: "left", points: new Uint32Array([0]) }],
      parts: ["post"], carries: [{ part: "post", points: [{ index: 1, weight: 1 }], mass: 0.2 }],
    },
  ],
  relations: [
    { type: "covered", id: "shut", of: "leftKnob", on: "rightKnob", tolerance: 0.001 },
    { type: "apart", id: "clear", a: ["left"], b: ["post"], gap: 0.01, tolerance: 0.001 },
  ],
  materials: [{ id: "brass", friction: 0.4 }],
  sounds: [{ id: "creak", values: [{ of: "both", value: 5 }] }],
  coordinates: [{ coordinate: { of: "left" }, stiffness: 3, damping: 1 }],
  ends: [
    { id: "leftHand", from: "root", site: "leftKnob", bend: { type: "fold", joint: "left", direction: 1 } },
    { id: "rightHand", from: "root", site: "rightKnob" },
  ],
  carriers: [{ link: "right", ends: ["rightHand"], speed: 2 }],
};

test("gives what is stated for a rig the names and the frames of the whole model", (): void => {
  // The doors stand 2 m aside, a quarter turn about +Y, which carries +X to -Z and +Z to +X.
  const half: number = Math.SQRT1_2;
  const yard = (part: IAutoMoviePartAssembly["uses"][string]["part"]): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "ground",
    uses: {
      ground: { part: block({}) },
      pair: { part, copies: ["a", "b"].map((key, index) => ({ key, frame: { xyz: [2 + index, 0, 0], xyzw: [0, half, 0, half] } })) },
    },
    joins: {},
  });
  const inner = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed(paired) } });
  assert.ok(inner.success, JSON.stringify(inner));
  assert.equal(inner.warnings, undefined);
  const whole = AutoMovieGeometryModel.assemblePart({ id: "yard", root: { part: yard(knobbed(paired)) } });
  assert.ok(whole.success, JSON.stringify(whole));
  const rig = whole.value.statedRig!;
  const close = (actual: object, expected: Readonly<Record<string, number>>): void => {
    for (const [key, value] of Object.entries(expected))
      assert.ok(nclose((actual as Readonly<Record<string, number>>)[key]!, value, 1e-12), `${key}: ${JSON.stringify(actual)}`);
  };

  const mirror = rig.symmetries![0]!;
  assert.deepEqual(rig.symmetries!.map(({ id }) => id), ["pair[a]:mirror", "pair[b]:mirror"]);
  assert.deepEqual(mirror.parts, [
    { from: "pair[a]:left", to: "pair[a]:right" },
    { from: "pair[a]:leftKnob", to: "pair[a]:rightKnob" },
    { from: "pair[a]:leftHand", to: "pair[a]:rightHand", of: "end" },
  ]);
  assert.deepEqual(mirror.preferred, ["pair[a]:rightKnob"]);
  assert.deepEqual(mirror.values.map(({ coordinate }) => coordinate.of), ["pair[a]:left"]);
  assert.ok(mirror.map.type === "mirror");
  close(mirror.map.point, { x: 2, y: 0, z: 0 });
  close(mirror.map.normal, { x: 0, y: 0, z: -1 });

  assert.deepEqual(rig.shares![0], { id: "pair[a]:both", parts: [{ coordinate: { of: "pair[a]:left" } }, { coordinate: { of: "pair[a]:right" } }] });
  assert.deepEqual(rig.sounds![0]!.values, [{ of: "pair[a]:both", value: 5 }]);
  assert.deepEqual(rig.coordinates![0], { coordinate: { of: "pair[a]:left" }, stiffness: 3, damping: 1 });
  assert.deepEqual(rig.carriers![0], { link: "pair[a]:right", ends: ["pair[a]:rightHand"], speed: 2 });
  assert.deepEqual(rig.relations!.slice(0, 2), [
    { type: "covered", id: "pair[a]:shut", of: "pair[a]:leftKnob", on: "pair[a]:rightKnob", tolerance: 0.001 },
    { type: "apart", id: "pair[a]:clear", a: ["pair[a]:left"], b: ["pair[a]:post:post"], gap: 0.01, tolerance: 0.001 },
  ]);
  assert.deepEqual(rig.materials, paired.materials);

  const [leaves, rope] = rig.loose!;
  assert.deepEqual(leaves, { type: "joints", id: "pair[a]:leaves", joints: ["pair[a]:left", "pair[a]:right"] });
  assert.ok(rope!.type === "cord");
  assert.deepEqual([rope.id, rope.fixed[0]!.link, rope.parts, rope.carries![0]!.part, rope.carries![0]!.mass],
    ["pair[a]:rope", "pair[a]:left", ["pair[a]:post:post"], "pair[a]:post:post", 0.2]);
  close(rope.rest, { 0: 2, 1: 0, 2: 0, 3: 2, 4: 0, 5: -1 });

  // The knob lies at -0.05 of a leaf that hangs 0.1 before its pin.
  const knob = rig.sites!.find(({ id }) => id === "pair[a]:leftKnob")!;
  assert.ok(knob.on.type === "link");
  assert.equal(knob.on.id, "pair[a]:left");
  close(knob.on.frame.position, { x: -0.15, y: 0, z: 0.1 });
  assert.deepEqual([knob.material, knob.holds, knob.surface!.type], ["brass", { x: { type: "open" } }, "patch"]);

  // y x (-0.15, 0, 0.1) is (0.1, 0, 0.15). The joint gives in against it, then the quarter turn.
  const hand = rig.ends!.find(({ id }) => id === "pair[a]:leftHand")!;
  assert.deepEqual([hand.from, hand.site], ["root", "pair[a]:leftKnob"]);
  assert.ok(hand.bend?.type === "travel");
  assert.equal(hand.bend.joint, "pair[a]:left");
  const size: number = Math.sqrt(0.1 * 0.1 + 0.15 * 0.15);
  close(hand.bend.direction, { x: -0.15 / size, y: 0, z: 0.1 / size });

  // A compiled part and its declaration give one rig.
  const reused = AutoMovieGeometryModel.assemblePart({
    id: "yard",
    root: { part: yard({ type: "reference", target: "part-model", id: "doors" }) },
    resolveCompiled: () => inner.value,
  });
  assert.ok(reused.success);
  const sorted = (stated: typeof rig): object => ({ ...stated, sites: [...stated.sites!].sort((a, b) => (a.id < b.id ? -1 : 1)) });
  assert.deepEqual(sorted(reused.value.statedRig!), sorted(rig));
});

test("publishes the stated surface, hold and material of a public site", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed(paired) } });
  assert.ok(made.success);
  const place = made.value.scene.affordances!.find(({ id }) => id === "leftKnob")!;
  assert.deepEqual(place.surface, {
    type: "patch",
    outline: [{ x: -0.02, z: -0.01 }, { x: 0.02, z: -0.01 }, { x: 0.02, z: 0.01 }, { x: -0.02, z: 0.01 }],
  });
  assert.deepEqual(place.holds, { x: { type: "open" } });
  const rig = made.value.statedRig!;
  assert.deepEqual(rig.sites!.map(({ id, material }) => [id, material]), [["leftKnob", "brass"], ["rightKnob", "brass"]]);
  assert.equal(rig.ends![0]!.site, "leftKnob");
  assert.deepEqual(rig.symmetries![0]!.parts[1], { from: "leftKnob", to: "rightKnob" });
});

test("gives the record of each material that a part, a site and a compiled part name", (): void => {
  const plain: IAutoMoviePartLeaf = block({});
  const slab: IAutoMoviePartLeaf = {
    ...plain,
    element: { ...plain.element, material: "steel" },
    sites: Object.fromEntries((["wood", "velvet"] as const).map((material) =>
      [material, { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" }, material }])),
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "slab", root: { part: slab } });
  assert.ok(inner.success);
  // A site that the assembly keeps to itself touches nothing, so it needs no record.
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: {
      type: "assembly", base: "slab", joins: {},
      uses: { slab: { part: { type: "reference", target: "part-model", id: "slab" } } },
      sites: { top: { use: "slab", name: "wood" } },
    } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success);
  for (const { substances } of [inner.value, outer.value]) {
    assert.deepEqual(Object.keys(substances).sort(), ["steel", "wood"]);
    assert.ok(substances["steel"]!.friction!.some(({ against }) => against === "steel"));
  }
});

test("tells each name that a rig cannot find and keeps the rest", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed({
    ...paired,
    symmetries: [{ ...paired.symmetries![0]!, preferred: [], parts: [{ from: "left", to: "rightKnob" }, ...paired.symmetries![0]!.parts] }],
    relations: [...paired.relations!, paired.relations![0]!, { type: "covered", id: "lost", of: "leftKnob", on: "left", tolerance: 1 }],
    coordinates: [{ coordinate: { of: "pin" }, stiffness: 1 }],
    materials: [{ id: "brass", friction: 0.4 }, { friction: 0.4, id: "brass" }, { id: "brass", friction: 0.5 }],
  }) } });
  assert.ok(!made.success && made.value !== null);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, ...segments.slice(2)]), [
    ["conflict", "materials", 2],
    ["reference", "symmetries", 0, "parts", 0],
    ["duplicate", "relations", 2, "id"],
    ["reference", "relations", 3, "on"],
    ["reference", "coordinates", 0, "coordinate", "of"],
  ]);
  const rig = made.value.statedRig!;
  assert.deepEqual([rig.symmetries![0]!.parts.length, rig.relations!.length, rig.coordinates, rig.materials],
    [3, 2, [], paired.materials]);
});

test("keeps the speed and the tolerance of a channel", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: doors({ channels: everything.channels! }) } });
  assert.ok(made.success);
  assert.deepEqual(made.value.statedRig?.channels, everything.channels);
});

test("tells an output that it cannot follow and keeps those of a compiled part", (): void => {
  const lit: IAutoMoviePartAssembly = {
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { type: "morph", target: "bend" } }],
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "lit", root: { part: lit } });
  assert.ok(inner.success);
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: { type: "assembly", base: "lamp", uses: { lamp: { part: { type: "reference", target: "part-model", id: "lit" } } }, joins: {} } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success);
  assert.deepEqual(outer.value.scene.outputs, [{ channel: "lamp:key", factor: 1, to: { type: "morph", target: "bend" } }]);

  const lost = AutoMovieGeometryModel.assemblePart({
    id: "lost",
    root: { part: { ...lit, outputs: [
      { channel: "absent", factor: 1, to: { type: "morph", target: "bend" } },
      { channel: "key", factor: 1, to: { type: "fill", part: "post", depth: 0.1 } },
    ] } },
  });
  assert.ok(!lost.success);
  assert.deepEqual(
    lost.errors.map(({ kind, segments }) => [kind, segments]),
    [["reference", ["root", "outputs", 0, "channel"]], ["unsupported", ["root", "outputs", 1, "to"]]],
  );
});

/** A room of 0.2 m each way holds 8 kg of water. Half full, 4 kg lie 0.05 m below its middle. */
test("weighs what lies in a room of a part model, however deep it stands", (): void => {
  const filled = (density?: number): IAutoMoviePartAssembly => ({
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { type: "fill", part: "post", share: 0.5, ...(density !== undefined && { density }) } }],
  });
  const nest = (part: IAutoMoviePartAssembly): IAutoMoviePartAssembly =>
    ({ type: "assembly", base: "tank", uses: { tank: { part } }, joins: {} });
  for (const [part, channel] of [[filled(1000), "key"], [nest(filled(1000)), "tank:key"]] as const) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "tank", root: { part } });
    assert.ok(made.success);
    const fills = AutoMovieGeometryModel.measurePartFills(made.value);
    assert.ok(fills.success);
    const [fill, ...others] = fills.value;
    assert.deepEqual([others.length, fill!.share, fill!.channels], [0, 0.5, [{ id: channel, factor: 1 }]]);
    const { mass } = fill!.rows.find(({ share }) => share === 0.5)!;
    assert.ok(nclose(mass.mass, 4, 1e-12) && nclose(mass.centerOfMass.y, -0.05, 1e-12));
  }
  // Without a density or a mass nothing is weighed, and a wrong one is told.
  const weigh = (density?: number) =>
    AutoMovieGeometryModel.measurePartFills(AutoMovieGeometryModel.assemblePart({ id: "tank", root: { part: filled(density) } }).value!);
  assert.deepEqual(weigh(), { success: true, value: [] });
  const wrong = weigh(-1);
  assert.ok(!wrong.success);
  assert.deepEqual([wrong.value, wrong.errors.map(({ kind }) => kind)], [[], ["range"]]);
});

test("an output names the parts that a use is drawn as, however deep it stands", (): void => {
  const stream = { type: "stream", speed: 1, falls: 0.2 } as const;
  const tap = (part: string): IAutoMoviePartAssembly => ({
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { ...stream, part } }],
  });
  const moved = (made: ReturnType<typeof AutoMovieGeometryModel.assemblePart>): readonly (readonly [string, string])[] => {
    const ids: ReadonlySet<string> = new Set(made.value!.scene.parts.map(({ id }) => id));
    return (made.value!.scene.outputs ?? []).map(({ channel, to }) => {
      assert.ok(to.type === "stream" && ids.has(to.part));
      return [channel, to.part];
    });
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "tap", root: { part: tap("left") } });
  assert.ok(inner.success);
  assert.deepEqual(moved(inner), [["key", "left:left"]]);

  // Two copies of the tap, declared again or compiled before, and one output over them all.
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } as const);
  for (const part of [tap("left"), { type: "reference", target: "part-model", id: "tap" } as const]) {
    const outer = AutoMovieGeometryModel.assemblePart({
      id: "sink",
      root: { part: {
        type: "assembly", base: "basin", joins: {},
        uses: { basin: { part: block({}) }, tap: { part, copies: ["a", "b"].map((key, x) => ({ key, frame: frame(x + 1) })) } },
      } },
      resolveCompiled: () => inner.value,
    });
    assert.ok(outer.success, JSON.stringify(outer.success || outer.errors));
    assert.deepEqual(moved(outer), [["tap[a]:key", "tap[a]:left:left"], ["tap[b]:key", "tap[b]:left:left"]]);
  }
  const rows = (part: string) => AutoMovieGeometryModel.assemblePart({
    id: "rows",
    root: { part: {
      type: "assembly", base: "basin", joins: {},
      uses: { basin: { part: block({}) }, jet: { part: block({}), copies: ["a", "b"].map((key, x) => ({ key, frame: frame(x + 1) })) } },
      rig: { channels: everything.channels! },
      outputs: [{ channel: "key", factor: 1, to: { ...stream, part } }],
    } },
  });
  assert.deepEqual(moved(rows("jet")), [["key", "jet[a]:jet[a]"], ["key", "jet[b]:jet[b]"]]);
  assert.deepEqual(moved(rows("jet[b]")), [["key", "jet[b]:jet[b]"]]);
  const lost = rows("spout");
  assert.ok(!lost.success);
  assert.deepEqual([lost.errors.map(({ kind, segments }) => [kind, segments]), moved(lost)],
    [[["reference", ["root", "outputs", 0, "to", "part"]]], []]);
});

test("the numbers of a rig follow the drawn sizes", (): void => {
  const travel = { dimension: "travel" } as const;
  const twice = { operator: "*", left: travel, right: 2 } as const;
  const made = (rig: IAutoMoviePartAssembly["rig"]) => AutoMovieGeometryModel.assemblePart({
    id: "doors",
    root: { part: { ...doors({}, "follower"), rig } },
    bindings: { travel: 20 },
  });
  const gear = {
    type: "table", id: "gear", leader: { of: "left" }, follower: { of: "right" }, rows: [{ leader: 0, follower: 0 }, { leader: twice, follower: travel }],
  } as const;
  const cam = {
    type: "formula", id: "cam", leader: { of: "key" }, follower: { of: "left" }, value: { type: "*", left: "leader", right: travel },
  } as const;
  const rig = {
    channels: [{ id: "key", unit: "deg", range: { least: 0, most: twice }, rest: travel }],
    materials: [{ id: "brass", friction: { operator: "/", left: travel, right: 50 } }],
    coordinates: [{ coordinate: { of: "left" }, stiffness: travel }],
    couplings: [gear, cam],
  } as const satisfies IAutoMoviePartAssembly["rig"];
  const plain: IAutoMovieModelRig = {
    channels: [{ id: "key", unit: "deg", range: { least: 0, most: 40 }, rest: 20 }],
    materials: [{ id: "brass", friction: 0.4 }],
    coordinates: [{ coordinate: { of: "left" }, stiffness: 20 }],
    couplings: [
      { type: "table", id: "gear", leader: { of: "left" }, follower: { of: "right" }, rows: [{ leader: 0, follower: 0 }, { leader: 40, follower: 20 }] },
      { type: "formula", id: "cam", leader: { of: "key" }, follower: { of: "left" }, value: { type: "*", left: "leader", right: 20 } },
    ],
  };
  const [drawn, stated] = [made(rig), made(plain)];
  assert.ok(drawn.success, JSON.stringify(drawn.success || drawn.errors));
  assert.deepEqual([drawn.value.statedRig, drawn.value.laws], [stated.value!.statedRig, stated.value!.laws]);

  // A row whose quantity is nowhere is left out alone.
  const lost = made({
    ...rig,
    materials: [{ id: "tin", friction: { dimension: "none" } }, ...rig.materials],
    coordinates: [{ coordinate: { of: "right" }, stiffness: { dimension: "none" } }, ...rig.coordinates],
    couplings: [{ ...gear, id: "lost", rows: [{ leader: 0, follower: { dimension: "none" } }] }, gear, cam],
  });
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors.map(({ segments }) => segments.slice(2)), [["materials", 0], ["coordinates", 0], ["couplings", 0]]);
  assert.deepEqual([lost.value!.statedRig, lost.value!.laws], [stated.value!.statedRig, stated.value!.laws]);
});

test("the root part of a model says how it flies", (): void => {
  const flight: IAutoMoviePartLeaf["flight"] = {
    restitution: { type: "rebound", drop: 2, rise: { dimension: "rise" } },
    drag: { coefficient: 0.5, area: { type: "circle", diameter: { dimension: "width" } } },
    outcome: { passLoss: 0.5 },
  };
  const ball: IAutoMoviePartLeaf = { ...block({}), flight };
  const bindings = { rise: 0.5, width: 0.2 } as const;
  const inner = AutoMovieGeometryModel.assemblePart({ id: "ball", root: { part: ball }, bindings });
  assert.ok(inner.success, JSON.stringify(inner.success || inner.errors));
  const { restitution, drag, contact } = inner.value.model;
  // A quarter of the height comes back, so half of the speed does.
  assert.deepEqual([restitution, drag!.coefficient, contact], [0.5, 0.5, { passLoss: 0.5 }]);
  assert.ok(nclose(drag!.area, Math.PI * 0.01, 1e-12));
  const { body } = inner.value.scene;
  assert.deepEqual([body!.restitution, body!.drag, body!.contact], [restitution, drag, contact]);

  // A model that is another one flies as that one does, and an assembly by its own statement alone.
  const reference = { type: "reference", target: "part-model", id: "ball" } as const;
  const held = (own?: IAutoMoviePartAssembly["flight"]): IAutoMoviePartAssembly =>
    ({ type: "assembly", base: "ball", uses: { ball: { part: ball } }, joins: {}, ...(own && { flight: own }) });
  for (const [part, sources, expected] of [
    [reference, { resolveCompiled: () => inner.value }, 0.5],
    [reference, { resolve: () => ({ part: ball }) }, 0.5],
    [held(), {}, null],
    [held({ restitution: 0.3 }), {}, 0.3],
  ] as const) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "thing", root: { part }, bindings, ...sources });
    assert.ok(made.success);
    assert.equal(made.value.model.restitution, expected);
    assert.deepEqual(made.value.model.drag, expected === 0.5 ? drag : null);
  }

  const wrong = AutoMovieGeometryModel.assemblePart({
    id: "ball",
    root: { part: { ...block({}), flight: { restitution: 1.5, drag: { coefficient: 0.5, area: { dimension: "none" } }, outcome: { fracture: 80, passLoss: 0.5 } } } },
  });
  assert.ok(!wrong.success);
  assert.deepEqual(wrong.errors.map(({ segments }) => segments.slice(2)), [["restitution"], ["drag"], ["outcome", "fracture"]]);
  assert.deepEqual([wrong.value!.model.restitution, wrong.value!.model.drag, wrong.value!.model.contact], [1, null, { passLoss: 0.5 }]);
});

test("takes the bound use of a copy where one is supplied", (): void => {
  const sized = (width: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: { shape: { type: "box", width, height: 0.1, depth: 0.1 }, weight: { type: "density", kgPerM3: 1000 } },
    ports: {},
  });
  const asked: string[] = [];
  const made = AutoMovieGeometryModel.assemblePart({
    id: "shelf",
    root: { part: {
      type: "assembly",
      base: "board",
      uses: {
        board: { part: sized(1) },
        books: { part: sized(0.1), copies: ["a", "b"].map((key) => ({ key, frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] } })) },
      },
      joins: {},
    } },
    resolveCopy: (path) => {
      asked.push(path.join("/"));
      return path.at(-1) === "books[b]" ? { part: sized(0.3) } : null;
    },
  });
  assert.ok(made.success);
  assert.deepEqual(asked, ["shelf/books[a]", "shelf/books[b]"]);
  // 1000 kg/m^3 over 0.1 by 0.1 metres is 10 kg for each metre of width.
  const masses: readonly number[] = [...Object.values(made.value.masses)].sort((a, b) => a - b);
  for (const [index, expected] of [1, 3, 10].entries()) assert.ok(nclose(masses[index]!, expected, 1e-12));
});

test("shares out a drawn total and meets the exact mass of a round part with it", (): void => {
  const post: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.1 }, { y: 0.5, outer: 0.1 }] },
      weight: { type: "density", kgPerM3: 1000 },
    },
    ports: { under: port(0, 0, 0) },
  };
  const foot: IAutoMoviePartLeaf = block({ top: port(0, 0, 0) });
  const own: number = 1000 * Math.PI * 0.01 * 0.5;
  const weigh = (bindings: Readonly<Record<string, number>>, unit: string, shared: boolean) =>
    AutoMovieGeometryModel.assemblePart({
      id: "stand",
      bindings,
      units: { load: unit },
      root: { part: {
        type: "assembly",
        base: "post",
        uses: {
          post: { part: post },
          ...(shared && { foot: { part: { ...foot, element: { ...foot.element, weight: { type: "allocated", share: 2 } } } } }),
        },
        joins: shared
          ? { foot: { type: "fixed", from: { use: "post", name: "under" }, to: { use: "foot", name: "top" } } }
          : {},
        totalKg: { dimension: "load" },
      } },
    });
  const split = weigh({ load: 20 }, "kg", true);
  assert.ok(split.success, JSON.stringify(split));
  assert.ok(nclose(split.value.masses["post:post"]!, own, 1e-12));
  assert.ok(nclose(split.value.masses["foot:foot"]!, 20 - own, 1e-12));
  // The facets of the post weigh less than it, and the total leaves nothing over.
  const met = weigh({ load: own }, "kg", false);
  assert.ok(met.success, JSON.stringify(met));

  // A total that nothing gives is told once, not again for each part that waits for it.
  for (const lost of [weigh({}, "kg", true), weigh({ load: 20 }, "m", true)]) {
    assert.ok(!lost.success && lost.value !== null);
    assert.deepEqual(lost.errors.map(({ producer, segments }) => [producer, segments]), [["model.bind", ["root", "totalKg"]]]);
    assert.deepEqual(lost.value.unweighed, ["foot:foot"]);
  }
});

/**
 * A copy comes before its use, then the root of the model that it uses, then what encloses it.
 * What a model states inside itself stays, whether it is compiled in place or beforehand.
 */
test("keeps the detail that a used model states for its own parts", (): void => {
  type Detail = "low" | "high";
  const leaf: IAutoMoviePartLeaf = block({ at: port(0, 0, 0) });
  const onto = (use: string) =>
    ({ type: "fixed", from: { use: "plain", name: "at" }, to: { use, name: "at" } }) as const;
  const inner = (detail?: Detail) => ({
    part: {
      type: "assembly",
      base: "plain",
      uses: { plain: { part: leaf }, fine: { part: leaf, detail: "high" }, rough: { part: leaf, detail: "low" } },
      joins: { fine: onto("fine"), rough: onto("rough") },
    },
    ...(detail && { detail }),
  }) as const;
  const reference = { type: "reference", target: "part-model", id: "inner" } as const;
  const drawn = (made: ReturnType<typeof AutoMovieGeometryModel.assemblePart>): Readonly<Record<string, Detail>> =>
    Object.fromEntries(made.value!.occurrences.map(({ path, detail }) => [path.slice(1).join("/"), detail]));
  let compared: number = 0;
  for (const own of [undefined, "low", "high"] as const)
    for (const use of [undefined, "low", "high"] as const)
      for (const copy of [undefined, "low", "high"] as const)
        for (const around of ["low", "high"] as const) {
          const root = {
            part: {
              type: "assembly",
              base: "one",
              uses: { one: { part: reference, ...(use && { detail: use }), copies: [{ key: "a", ...(copy && { detail: copy }) }] } },
              joins: {},
            },
          } as const;
          const compiled = AutoMovieGeometryModel.assemblePart({ id: "inner", root: inner(own) }).value!;
          const expected = { "one[a]/plain": copy ?? use ?? own ?? around, "one[a]/fine": "high", "one[a]/rough": "low" };
          for (const sources of [{}, { resolveCompiled: () => compiled }]) {
            const outer = AutoMovieGeometryModel.assemblePart({ id: "outer", root, detail: around, resolve: () => inner(own), ...sources });
            assert.deepEqual(drawn(outer), expected);
            // One level further out, what the outer model states stays and the rest goes along.
            const last = AutoMovieGeometryModel.assemblePart({
              id: "last", root: { part: { ...reference, id: "outer" }, detail: "high" }, resolveCompiled: () => outer.value,
            });
            assert.deepEqual(drawn(last), { ...expected, "one[a]/plain": copy ?? use ?? own ?? "high" });
            compared += 1;
          }
        }
  assert.equal(compared, 108);
});

test("tells each field of a part that the compiled model does not follow", (): void => {
  const strap: IAutoMoviePartLeaf = {
    ...block({}),
    form: {
      control: "press",
      rows: [{ at: 0 }, { at: 1, shape: block({}).element.shape }],
    },
  };
  const root = (part: IAutoMoviePartLeaf, webs?: IAutoMoviePartAssembly["webs"]) => ({
    part: { type: "assembly", base: "strap", uses: { strap: { part } }, joins: {}, ...(webs && { webs }) },
  }) as const;
  const made = AutoMovieGeometryModel.assemblePart({
    id: "roller",
    root: root(strap, { band: { lines: [], material: "fabric", color: "#808080" } } as unknown as IAutoMoviePartAssembly["webs"]),
  });
  assert.ok(made.success, JSON.stringify(made));
  assert.deepEqual(
    made.warnings!.map(({ kind, segments }) => [kind, segments]),
    [["webs", "band"], ["uses", "strap", "form"]]
      .map((at) => ["unsupported", ["root", ...at]]),
  );
  assert.equal(AutoMovieGeometryModel.assemblePart({ id: "roller", root: root(block({})) }).warnings, undefined);
});

test("compiles squeeze, cord and sheet yields with held ports and carried parts", (): void => {
  const squeeze = {
    type: "squeeze" as const,
    area: 0.03,
    readings: [{ load: 50, depth: 0.02 }, { load: 120, depth: 0.05 }],
    greatest: 0.08,
    source: "ISO 2439",
  };
  const cushion = AutoMovieGeometryModel.assemblePart({
    id: "cushion",
    root: { part: { ...block({}), yields: squeeze } },
  });
  assert.ok(cushion.success && cushion.warnings === undefined, JSON.stringify(cushion));
  assert.deepEqual(cushion.value.model.yields["cushion"], squeeze);

  // A cord with no fixed join lies loose; fastened at one end and carrying a bead at the other.
  const cordMatter = { stretch: 5000, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "test" };
  const ropeLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "strut",
        from: { part: null },
        to: { part: null, offset: { y: -0.5 } },
        radius: 0.005,
      },
      weight: { type: "measured", kg: 0.1 },
      color: "#808080",
      roughness: 0.5,
    },
    ports: { top: port(0, 0, 0), tip: port(0, -0.5, 0) },
    yields: { type: "cord", matter: cordMatter },
  };
  const looseRope = AutoMovieGeometryModel.assemblePart({ id: "rope", root: { part: ropeLeaf } });
  assert.ok(looseRope.success && looseRope.warnings === undefined);
  assert.deepEqual(looseRope.value.model.yields["rope"], { type: "cord", matter: cordMatter, held: [] });

  const pendulum = AutoMovieGeometryModel.assemblePart({
    id: "pendulum",
    root: {
      part: {
        type: "assembly",
        base: "hook",
        uses: {
          hook: { part: block({ tie: port(0, 0, 0) }) },
          cord: { part: ropeLeaf },
          bead: { part: block({ top: port(0, 0.1, 0) }) },
        },
        joins: {
          hang: { type: "fixed", from: { use: "hook", name: "tie" }, to: { use: "cord", name: "top" } },
          carry: { type: "fixed", from: { use: "cord", name: "tip" }, to: { use: "bead", name: "top" } },
        },
      },
    },
  });
  assert.ok(pendulum.success, JSON.stringify(pendulum));
  const cordYield = pendulum.value.model.yields["cord:cord"];
  assert.ok(cordYield && cordYield.type === "cord");
  assert.equal(cordYield.held.length, 1);
  assert.ok(Object.hasOwn(pendulum.value.sites, cordYield.held[0]!));
  assert.deepEqual(cordYield.carries, ["bead:bead"]);

  // A sheet (hammock) held at two ports by two fixed joins creates two holds without a loop conflict.
  const clothLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "plate",
        from: { part: null, offset: { x: -0.5 } },
        to: { part: null, offset: { x: 0.5 } },
        across: { x: 0, y: 0, z: 1 },
        width: 0.5,
        thickness: 0.002,
        lies: "above",
      },
      weight: { type: "measured", kg: 0.4 },
      color: "#c0c0c0",
      roughness: 0.8,
    },
    ports: { left: port(-0.5, 0, 0), right: port(0.5, 0, 0) },
    yields: { type: "sheet", fabric: { bending: 1e-4 }, along: "x", source: "test" },
  };
  const hammock = AutoMovieGeometryModel.assemblePart({
    id: "hammock",
    root: {
      part: {
        type: "assembly",
        base: "stand",
        uses: {
          stand: { part: block({ left: port(-0.5, 0, 0), right: port(0.5, 0, 0) }) },
          cloth: { part: clothLeaf },
        },
        joins: {
          left: { type: "fixed", from: { use: "stand", name: "left" }, to: { use: "cloth", name: "left" } },
          right: { type: "fixed", from: { use: "stand", name: "right" }, to: { use: "cloth", name: "right" } },
        },
      },
    },
  });
  assert.ok(hammock.success, JSON.stringify(hammock));
  const sheetYield = hammock.value.model.yields["cloth:cloth"];
  assert.ok(sheetYield && sheetYield.type === "sheet");
  assert.equal(sheetYield.held.length, 2);

  // Drawn-only leaf, cord on a box, and cord+form conflict are rejected cleanly.
  const drawnBad = AutoMovieGeometryModel.assemblePart({
    id: "drawn",
    root: { part: { ...block({}), element: { ...block({}).element, weight: { type: "drawing" } }, yields: squeeze } },
  });
  assert.ok(!drawnBad.success && drawnBad.errors.some(({ kind }) => kind === "unsupported"));
  const boxCord = AutoMovieGeometryModel.assemblePart({
    id: "box-cord",
    root: { part: { ...block({}), yields: { type: "cord", matter: cordMatter } } },
  });
  assert.ok(!boxCord.success && boxCord.errors.some(({ kind }) => kind === "unsupported"));
  const cordForm = AutoMovieGeometryModel.assemblePart({
    id: "cord-form",
    root: { part: { ...ropeLeaf, form: { control: "pull", rows: [{ at: 0 }, { at: 1, shape: ropeLeaf.element.shape }] } } },
  });
  assert.ok(!cordForm.success && cordForm.errors.some(({ kind }) => kind === "conflict"));
});

test("registers a leaf form control for forwarding and coupling, and validates its rows", (): void => {
  const pressed: IAutoMoviePartLeaf.Shape = { type: "box", width: 0.24, height: 0.16, depth: 0.24 };
  const clay: IAutoMoviePartLeaf = {
    ...block({ base: port(0, 0, 0) }),
    form: {
      control: "worked",
      rows: [{ at: 0 }, { at: 0.5, shape: pressed }, { at: 1, shape: pressed }],
    },
  };
  const wheel: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "clay",
    uses: { clay: { part: clay } },
    joins: {},
    controls: { worked: { use: "clay", name: "worked" } },
  };
  const made = AutoMovieGeometryModel.assemblePart({ id: "wheel", root: { part: wheel } });
  assert.ok(made.success, JSON.stringify(made));
  assert.deepEqual(made.value.controls["worked"], {
    kind: "channel",
    target: "clay:worked",
    drive: "independent",
    writable: true,
    unit: "1",
    range: [0, 1],
    home: 0,
    occurrence: ["wheel", "clay"],
  });
  assert.ok(made.warnings?.some(({ kind, segments }) => kind === "unsupported" && segments.at(-1) === "form"));

  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: ["worked"] });
  assert.ok(reader.success);
  assert.ok(reader.value.pose({ worked: 0.5 }).success);
  assert.ok(!reader.value.pose({ worked: 1.5 }).success);

  // Invalid forms report findings and expose no control.
  for (const [badForm, expectedKind] of [
    [{ control: "", rows: [{ at: 0 }, { at: 1, shape: pressed }] }, "range"],
    [{ control: "worked", rows: [{ at: 0 }] }, "range"],
    [{ control: "worked", rows: [{ at: 1 }, { at: 1, shape: pressed }] }, "range"],
    [{ control: "worked", rows: [{ at: 0, shape: pressed }, { at: 1, shape: pressed }] }, "conflict"],
    [{ control: "worked", rows: [{ at: 0 }, { at: 1 }] }, "conflict"],
  ] as const) {
    const bad = AutoMovieGeometryModel.assemblePart({
      id: "bad-form",
      root: { part: { ...clay, form: badForm } },
    });
    assert.ok(!bad.success);
    assert.ok(bad.errors.some(({ kind }) => kind === expectedKind), JSON.stringify(bad.errors));
    assert.equal(bad.value?.controls["worked"], undefined);
  }
});

test("warns when high detail is requested on a leaf without a drawing while keeping physical products identical", (): void => {
  const plainLeaf: IAutoMoviePartLeaf = block({ base: port(0, 0, 0) });
  const detailedLeaf: IAutoMoviePartLeaf = {
    ...plainLeaf,
    drawing: { type: "bevel", width: 0.2, height: 0.2, depth: 0.2, inset: 0.02 },
  };
  const assembly = (leg: IAutoMoviePartLeaf): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "frame",
    uses: {
      frame: { part: { type: "frame", ports: { mount: port(0, 0, 0) } } },
      leg: { part: leg },
    },
    joins: {
      hinge: {
        type: "hinge",
        from: { use: "frame", name: "mount" },
        to: { use: "leg", name: "base" },
        range: [0, 90],
      },
    },
    controls: { swing: { joint: "hinge" } },
    ports: { base: { use: "frame", name: "mount" } },
  });

  // Missing drawing on a leaf at high detail emits a warning naming the part; low detail is silent.
  const noDrawLow = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "low", root: { part: assembly(plainLeaf) } });
  const noDrawHigh = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "high", root: { part: assembly(plainLeaf) } });
  assert.ok(noDrawLow.success && noDrawHigh.success);
  const lowApp = AutoMovieGeometryModel.realizePartAppearance(noDrawLow.value);
  const highApp = AutoMovieGeometryModel.realizePartAppearance(noDrawHigh.value);
  assert.ok(lowApp.success && lowApp.warnings === undefined);
  assert.ok(highApp.success);
  assert.deepEqual(
    highApp.warnings?.map(({ producer, kind, value }) => [producer, kind, value]),
    [["model.drawing", "missing", "bench/leg"]],
  );

  // Supplying a drawing clears the warning, changes the drawn mesh, and preserves every physical product.
  const withDrawLow = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "low", root: { part: assembly(detailedLeaf) } });
  const withDrawHigh = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "high", root: { part: assembly(detailedLeaf) } });
  assert.ok(withDrawLow.success && withDrawHigh.success);
  const richLow = AutoMovieGeometryModel.realizePartAppearance(withDrawLow.value);
  const richHigh = AutoMovieGeometryModel.realizePartAppearance(withDrawHigh.value);
  assert.ok(richLow.success && richLow.warnings === undefined);
  assert.ok(richHigh.success && richHigh.warnings === undefined);
  assert.notDeepEqual(richHigh.value.parts[0]!.geometry, richLow.value.parts[0]!.geometry);
  assert.deepEqual(withDrawHigh.value.model.properties, withDrawLow.value.model.properties);
  assert.deepEqual(withDrawHigh.value.masses, withDrawLow.value.masses);
  assert.deepEqual(withDrawHigh.value.solids, withDrawLow.value.solids);
  assert.deepEqual(withDrawHigh.value.sites, withDrawLow.value.sites);
  assert.deepEqual(withDrawHigh.value.ports, withDrawLow.value.ports);
  assert.deepEqual(withDrawHigh.value.joints, withDrawLow.value.joints);
  const lowReader = AutoMovieGeometryModel.preparePart(withDrawLow.value, { ports: ["base"], controls: ["swing"] });
  const highReader = AutoMovieGeometryModel.preparePart(withDrawHigh.value, { ports: ["base"], controls: ["swing"] });
  assert.ok(lowReader.success && highReader.success);
  assert.deepEqual(highReader.value.pose({ swing: 45 }), lowReader.value.pose({ swing: 45 }));
  assert.deepEqual(highReader.value.solids({ swing: 45 }), lowReader.value.solids({ swing: 45 }));
});

test("tells an unnamed site of a frame",(): void => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bare",
    root: { part: {
      type: "frame",
      ports: { base: port(0, 0, 0) },
      sites: { "": { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    } },
  });
  assert.ok(!made.success);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["root", "sites"]]]);
});

test("tells a drawing without any part and compiles and poses the same model", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bones",
    root: { part: {
      type: "assembly",
      base: "hip",
      uses: { hip: { part: { type: "frame", ports: { knee: port(0, 0, 0) } } }, shin: { part: { type: "frame", ports: { top: port(0, 0, 0), foot: port(1, 0, 0) } } } },
      joins: { knee: { type: "hinge", from: { use: "hip", name: "knee" }, to: { use: "shin", name: "top" }, range: [0, 90] } },
      ports: { foot: { use: "shin", name: "foot" } },
      controls: { knee: { joint: "knee" } },
    } },
  });
  assert.ok(made.success);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: ["foot"], controls: ["knee"] });
  assert.ok(reader.success && reader.value.pose({ knee: 90 }).success);
  const drawn = AutoMovieGeometryModel.realizePartAppearance(made.value);
  assert.ok(!drawn.success && drawn.value !== null);
  assert.deepEqual(drawn.errors.map(({ producer, kind, segments }) => [producer, kind, segments]), [["model.drawing", "missing", ["root"]]]);
  assert.deepEqual(drawn.value.parts, []);

  const solid = AutoMovieGeometryModel.assemblePart({ id: "post", root: { part: block({}) } });
  assert.ok(solid.success && AutoMovieGeometryModel.realizePartAppearance(solid.value).success);
});
