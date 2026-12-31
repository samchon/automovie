import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../test/skin-rig/drawHumanTestBody";
import { HUMAN_SKIN_ASSEMBLY } from "./HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { composeHumanSkin } from "./composeHumanSkin";
import { isSelfSymmetricSketch } from "./isSelfSymmetricSketch";
import { keepHumanSkinParts } from "./keepHumanSkinParts";

/** A short octagonal tube in millimetres. The fourth point after the back is the front. */
function tube(places: number[], notch: number): IHumanSkinSketch {
  const ring = [[0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2]] as const;
  return {
    places, suprasternale: notch, detail: 1, start: [0, -6, 0], end: [0, 10, 0],
    rows: places.map((place) => ring.map(([x, z]): AutoMovieVector3Tuple => [x, 4 * (place - 2), z])),
    turns: [{ row: places.indexOf(notch), points: [4] }],
  };
}

test.each([64, 128])("reflection follows the reversed edges of a rotated %i-point ring in one scan", (count) => {
  const ring = Array.from({ length: count }, (_, i): AutoMovieVector3Tuple => {
    const k = (i + 1) % count;
    const distance = Math.min(k, count - k);
    return [k === count / 2 ? 0 : k < count / 2 ? distance : -distance, 0, distance];
  });
  let reads = 0;
  const row = new Proxy(ring, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  });
  const sketch = { detail: 1, rows: [row, row] };
  assert.ok(isSelfSymmetricSketch(sketch));
  assert.ok(reads <= 4 * count + 4, `${reads} point reads`);
  [ring[1], ring[2]] = [ring[2]!, ring[1]!];
  assert.equal(isSelfSymmetricSketch(sketch), false);
});

test("the ring and little finger leave a web through the rounded palm join on both hands", () => {
  const { sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE.heavyMan.params, undefined, "arm");
  const arm = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(Object.keys(sketches)))!;
  const { tree, mirror } = composeHumanSkin(arm, sketches);
  assert.ok(mirror);
  const distance = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  // Check the first intact shaft section beyond each web. Missing digits
  // would leave the old bridge point outside too.
  const centers = ["index", "middle", "ring", "pinky"].map((name) => {
    const finger = sketches[name]!;
    const row = finger.rows[finger.places!.findIndex((place) => place >= 1.45)]!;
    const center = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sum(...row), 1 / row.length);
    assert.ok(distance(center) < -finger.detail, `missing ${name} shaft`);
    return center;
  });
  for (let i = 1; i < centers.length; ++i) {
    const gap = distance(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(centers[i - 1]!, centers[i]!), 0.5));
    assert.ok(gap > sketches.pinky!.detail, `shaft gap ${i} has only ${gap} mm clearance`);
  }
  // On the former bridge the three unjoined skins were each over 3.6 mm away.
  for (const side of [-1, 1]) {
    const gap = distance([side * 599.66, 966.288, 251.06]);
    assert.ok(gap > sketches.pinky!.detail, `web clearance ${gap} mm`);
  }
});

test("each finger blend follows its own narrowest web without changing a section", () => {
  const fingers = ["index", "middle", "ring", "pinky"];
  const assembly: IHumanSkinNode = {
    type: "pair", radius: 0,
    child: { type: "union", radius: { share: 2, of: fingers, fingerWebs: true }, children: fingers },
  };
  const finger = (x: number, stagger = 0): IHumanSkinSketch => ({
    places: [0.85, 1.1, 1.4, 1.5, 2], detail: 0.8, half: 5,
    rows: [6, 5, 4, 2, 2].map((width, i) => {
      const y = i + stagger;
      return [[x + width, y, 0], [x, y, 3], [x - width, y, 0], [x, y, -3]] as AutoMovieVector3Tuple[];
    }),
  });
  const sketches = Object.fromEntries(fingers.map((name, i) => [name, finger(10 * i)]));
  // Each free shaft straddles two rows. A reflected hand must use
  // their common measurement, even when both sides have their own join.
  let visits = 0;
  const counted = Object.fromEntries(Object.entries(sketches).map(([name, sketch]) => [
    name, { ...sketch, rows: new Proxy(sketch.rows, {
      get(rows, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
        return Reflect.get(rows, key);
      },
    }) },
  ]));
  const pair = composeHumanSkin(assembly, counted);
  assert.ok(pair.mirror);
  assert.equal(pair.tree.type, "union");
  assert.deepEqual(pair.tree.children.map((node) => node.type === "union" && node.radius), [4, 4]);
  assert.deepEqual(pair.notes, []);
  const budget = 2 * fingers.length;
  assert.ok(visits <= budget, `${visits} rows for the reflected pair`);
  visits = 0;
  for (const node of pair.tree.children) {
    const separate = composeHumanSkin(assembly.child, counted);
    assert.equal(node.type, "union");
    assert.equal(separate.tree.type, "union");
    assert.equal(separate.tree.radius, node.radius);
    assert.deepEqual(separate.notes, pair.notes);
  }
  assert.ok(visits > budget, "two independent measurements read both sets of sections");

  const widths = (x: number, stagger = 0) => {
    const parts: Record<string, IHumanSkinSketch> = { ...sketches, "pinky.right": finger(x, stagger) };
    const { tree, mirror, notes } = composeHumanSkin(assembly, parts);
    assert.equal(mirror, undefined);
    assert.equal(tree.type, "union");
    const radii = tree.children.map((join) => {
      assert.equal(join.type, "union");
      for (const child of join.children) {
        assert.equal(child.type, "part");
        assert.equal(child.sketch, parts[child.name] ?? sketches[child.name.replace(/\.right$/u, "")]);
      }
      return join.radius;
    });
    return { radii, notes };
  };
  // Each wall is 3 mm from its center at the interpolated exit.
  assert.deepEqual(widths(28), { radii: [4, 2], notes: [] });
  // Moving a knuckle along the shaft leaves the same 2 mm between the walls.
  assert.deepEqual(widths(28, -2), widths(28));
  assert.deepEqual(widths(26, 2), widths(26));
  const touching = widths(26);
  // The two 3 mm walls meet at x = 23. A sampling floor of one
  // quarter of the 0.8 mm cell must not widen the physical join.
  assert.deepEqual(touching.radii, [4, 0]);
  assert.deepEqual(touching.notes, [{
    node: "index",
    contract: "each web keeps the clearance of its free shafts",
    detail: "The 0 mm shaft gap limits the round below the 0.2 mm local sampling floor. Kept the physical gap limit.",
  }]);
  const thin = composeHumanSkin(assembly, { ...sketches, index: { ...sketches.index!, half: 0.05 } });
  assert.deepEqual(thin.notes.map((note) => note.detail), ["left", "right"].map((side) =>
    `The 0.1 mm round is below the 0.2 mm local sampling floor on the ${side} drawing. Retained the requested width.`));
});

test.each([8, 16])("Prove which reflected loft settlements survive a unilateral socket edit over %i intervals", (count) => {
  const places = Array.from({ length: count + 1 }, (_, i) => 1 + 3 * i / count);
  const sketches: Record<string, IHumanSkinSketch> = {};
  const supply = (node: IHumanSkinNode): void => {
    if (typeof node === "string") {
      sketches[node] ??= { ...tube(places, 2.5), half: 32, detail: 0.2 };
    } else if (node.type === "pair") supply(node.child);
    else node.children.forEach(supply);
  };
  supply(HUMAN_SKIN_ASSEMBLY);
  const read = (changes: Record<string, IHumanSkinSketch>) => {
    const { tree, mirror } = composeHumanSkin(HUMAN_SKIN_ASSEMBLY, { ...sketches, ...changes });
    const joins: number[] = [];
    const order: string[] = [];
    const parts = new Map<string, AutoMovieGeometryLoftAssembly.IPart>();
    const shared: string[] = [];
    const cutters: string[] = [];
    const visit = (node: AutoMovieGeometryLoftAssembly.INode, cut: boolean): void => {
      if (node.type !== "part") {
        joins.push(node.radius);
        node.children.forEach((child, i) => visit(child, cut || (node.type === "difference" && i > 0)));
        return;
      }
      order.push(node.name);
      parts.set(node.name, node);
      if (cut) cutters.push(node.name);
      else if (node.name.endsWith(".right")) {
        const left = parts.get(node.name.slice(0, -6))!;
        assert.deepEqual(left.places, []);
        assert.deepEqual(node.places, [AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [1, 0, 0] })]);
        if (left.sketch === node.sketch) shared.push(left.name);
      }
    };
    visit(tree, false);
    return { order, shared, cutters, joins, parts, mirror };
  };
  const rest = read({});
  assert.ok(rest.mirror);
  // Each of the ten digits has an extensor. Four further raised
  // parts follow the ribs, elbow, thumb base and medial foot.
  const reliefs = [
    "thumb", "index", "middle", "ring", "pinky", "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe",
  ].map((digit) => digit + "Extensor").concat("costalMargin", "olecranon", "thenarPad", "navicular");
  for (const part of reliefs) assert.ok(rest.shared.includes(part), part);
  assert.equal(rest.order.length - rest.cutters.length, 68 + 2 * reliefs.length);
  assert.equal(rest.shared.length, 31 + reliefs.length);
  for (const name of ["helix", "conchaBack", "noseRim", "patella", "scapula"])
    assert.ok(rest.shared.includes(name), name);
  assert.ok(rest.parts.has("noseTip"));
  for (const name of ["earCanal", "concha", "nostril", "earHollow", "globe"])
    for (const side of ["", ".right"]) assert.ok(rest.cutters.includes(name + side), name + side);
  const socket = tube(places, 2.5);
  const change = { "globe.right": { ...socket, detail: 0.2, end: [1, 10, 0] as AutoMovieVector3Tuple } };
  const edited = read(change);
  assert.equal(edited.mirror, undefined);
  assert.deepEqual(edited.order, rest.order);
  assert.deepEqual(edited.joins, rest.joins);
  assert.deepEqual(edited.shared, rest.shared);
  assert.ok(edited.cutters.includes("globe.right"));
  assert.notDeepEqual(edited.parts.get("globe.right"), rest.parts.get("globe.right"));
  // Matching local shapes and frames alone do not certify a settlement.
  // The cutter differs even when the entire additive list is unchanged.
  const limbs = edited.shared.filter((name) => !["lids", "ear", "helix", "conchaBack", "noseWing", "noseRim"].includes(name));
  assert.equal(limbs.length, 25 + reliefs.length);
  for (const name of limbs) {
    assert.deepEqual(edited.parts.get(name), rest.parts.get(name));
    assert.deepEqual(edited.parts.get(name + ".right"), rest.parts.get(name + ".right"));
  }
  const narrow = read({ ...change, "lids.right": { ...sketches.lids!, half: 16 } });
  assert.deepEqual(narrow.order, rest.order);
  assert.deepEqual(narrow.shared, rest.shared.filter((name) => name !== "lids"));
  const rightOnly = narrow.joins.filter((width) =>
    nclose(width, 16 * (0.4 / 15.85), 1e-12) || nclose(width, 16 * (1 / 15.85), 1e-12),
  );
  const leftKept = narrow.joins.filter((width) =>
    nclose(width, 32 * (0.4 / 15.85), 1e-12) || nclose(width, 32 * (1 / 15.85), 1e-12),
  );
  assert.equal(rightOnly.length, 2);
  assert.equal(leftKept.length, 2);
  assert.deepEqual(read(change), edited);
  assert.deepEqual(read({}), rest);
});

function trunk(sketch: IHumanSkinSketch): AutoMovieGeometryLoftAssembly.IPart {
  const { tree } = composeHumanSkin("trunk", { trunk: sketch });
  assert.equal(tree.type, "part");
  return tree;
}

test("the notch keeps each side's share of a bone without moving the measured rows", () => {
  // Two different row counts, with a halfway section on either side of the notch.
  const first = tube([1, 2, 2.25, 2.5, 2.75, 3, 4], 2.5);
  const next = tube([1, 2, 2.25, 2.375, 2.75, 2.875, 3, 4], 2.75);
  for (const source of [first, next]) {
    const measured = structuredClone(source);
    const { sketch } = trunk(source);
    assert.deepEqual(source, measured);
    assert.equal(sketch.rows, source.rows);
    assert.equal(sketch.start, source.start);
    assert.equal(sketch.end, source.end);
    const row = source.places!.indexOf(source.suprasternale!);
    assert.deepEqual(sketch.turns, [{ row, points: [4], landmark: "suprasternale" }]);
    const places = sketch.places!;
    assert.deepEqual([places[0], places[1], places[row], ...places.slice(-2)], [1, 2, 2.744, 3, 4]);
    assert.ok(places.every((p, i) => i === 0 || p > places[i - 1]!));
    // Undo the affine map. Each side uses one subtraction, division, product and sum.
    for (const i of [row - 1, row + 1]) {
      const joint = i < row ? 2 : 3;
      const share = (places[i]! - joint) / (2.744 - joint);
      assert.ok(nclose(share, 0.5, 8 * Number.EPSILON));
      assert.ok(nclose(joint + share * (source.suprasternale! - joint), source.places![i]!, 8 * Number.EPSILON));
    }
  }
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(trunk(first));
  const carried = AutoMovieGeometryLoftAssembly.carry(net, trunk(next));
  if (carried.incompatible !== null) assert.fail(carried.incompatible.join(", "));
  assert.equal(carried.positions.length, 3 * net.owners.length);
  const { suprasternale: _place, ...other } = tube([1, 2, 2.744, 3, 4], 2.744);
  assert.equal(trunk(other).sketch, other);
  for (const different of [
    other,
    { ...other, turns: [{ row: 2, points: [4], landmark: "cervicale" }] },
    { ...next, turns: [{ row: 4, points: [3] }] },
    tube([1, 2, 3, 3.25, 4], 3.25),
  ]) assert.ok(AutoMovieGeometryLoftAssembly.carry(net, trunk(different)).incompatible?.length);
  assert.ok(AutoMovieGeometryLoftAssembly.carry(net, trunk(next), { point: [0, 0, 0], normal: [1, 0, 0] }).incompatible?.length);
});

test("reflection shares the addressed sketch and preserves the order of its turns", () => {
  const source = tube([1, 2, 2.5, 3, 4], 2.5);
  const extra = { row: 1, points: [1] };
  const sketch = { ...source, turns: [extra, ...source.turns!] };
  const { tree } = composeHumanSkin({ type: "pair", child: "side", radius: 0 }, { side: sketch });
  assert.ok(tree.type === "union");
  const [left, right] = tree.children;
  assert.ok(left?.type === "part" && right?.type === "part");
  assert.equal(left.sketch, right.sketch);
  assert.equal(left.sketch.turns![0], extra);
  assert.equal(left.sketch.turns![1]!.landmark, "suprasternale");
  assert.throws(() => trunk({ ...source, turns: [extra] }), /measured section/u);
  assert.throws(() => trunk({ ...source, turns: [{ row: 2, points: [4], landmark: "cervicale" }] }), /measured section/u);
  assert.throws(() => trunk(tube([1, 2.75, 2.5, 3, 4], 2.5)), /must rise/u);
});

// Two octagonal walls meet near (2, 0, 2). Change only the metadata of a
// distant lid. The solids, their order and the mirror decision stay fixed.
for (const part of ["lips", "earHollow", "lipSlit"]) {
  test(`A narrower right eye leaves the ${part} seam in place`, () => {
    const node = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["head", part]))!;
    const base = tube([1, 2, 2.5, 3, 4], 2.5);
    function wall(offset: number, half: number): IHumanSkinSketch {
      const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x + offset, y, z];
      return {
        detail: 0.28, half,
        start: move(base.start!), end: move(base.end!),
        rows: base.rows.map((row) => row.map(move)),
      };
    }
    const head = wall(0, 50);
    const other = wall(4, 25);
    const read = (half: number, detail: number) => {
      const lids = { ...wall(40, 15), detail };
      const { tree, mirror } = composeHumanSkin(node, {
        head, lips: other, ear: wall(15, 15), [part]: other,
        lids, "lids.right": { ...lids, half },
      });
      return AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
    };
    const sample = (half: number, detail: number) => {
      const distance = read(half, detail);
      const outside = distance([0, 0, 4]);
      const seam: number[] = [];
      for (let i = -16; i <= 16; ++i) {
        const x = 2 + i / 64;
        seam.push(distance([x, 0, 2]), distance([x, 0, 2.0625]));
      }
      return { outside, seam };
    };
    const fixed = sample(15, 0.28);
    assert.equal(sample(12, 0.28).outside, fixed.outside);
    assert.deepEqual(sample(16, 0.28), fixed);
    assert.deepEqual(sample(12, 1), sample(15, 1));
    assert.deepEqual(sample(12, 0.28).seam, fixed.seam);
  });
}

test("Each facial join follows its own breadth and minimum cell size", () => {
  const base = tube([1, 2, 2.5, 3, 4], 2.5);
  const head = { rows: base.rows, start: base.start!, end: base.end!, detail: 0.2 };
  function inspect(part: string, mouth: number, ear: number, lid: number, detail: number) {
    const lips = { ...head, detail, half: mouth };
    const lids = { ...head, detail, half: lid };
    const node = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["head", part]))!;
    const { tree, notes } = composeHumanSkin(node, {
      head, lips, lids, globe: head, lipSlit: head, "mouth.sac": head,
      ear: { ...head, detail, half: ear }, earHollow: head,
    });
    assert.ok(tree.type !== "part");
    return { radius: tree.radius, detail: tree.detail, notes };
  }
  for (const scale of [0.8, 1, 1.2]) {
    for (const [part, radius] of [
      ["lips", 1], ["lipSlit", 0.4], ["mouth.sac", 0.4],
      ["earHollow", 0.4], ["lids", 1], ["globe", 0.4],
    ] as const) {
      const mouth = part === "lips" || part === "lipSlit" || part === "mouth.sac";
      const ear = part === "earHollow";
      const read = (detail: number) => inspect(part, mouth ? 25 * scale : 25,
        ear ? 13.7 * scale : 13.7, mouth || ear ? 15.85 : 15.85 * scale, detail);
      const fine = read(0.1);
      const nominal = read(0.2);
      assert.ok(nclose(nominal.radius, scale * radius, 1e-12), part);
      assert.equal(fine.radius, nominal.radius);
      assert.equal(fine.detail, undefined);
      assert.equal(nominal.detail, undefined);
      assert.deepEqual(fine.notes, []);
      assert.deepEqual(nominal.notes, []);
      // Within 1/4 of the part cell size, conservative local blend refinement preserves the
      // exact physical join width without widening or emitting an unresolved-grid finding.
      const local = read(1.25);
      assert.ok(nclose(local.radius, scale * radius, 1e-12), part);
      assert.ok(local.detail !== undefined && nclose(local.detail, scale * radius, 1e-12), part);
      assert.deepEqual(local.notes, []);
      // Beyond the 1/4 local refinement cap (detail = 5.0 -> floor 1.25 mm), the join clamps
      // to 1.25 mm and emits an explicit unresolved-grid diagnostic.
      const coarse = read(5.0);
      assert.equal(coarse.radius, 1.25);
      assert.equal(coarse.detail, 1.25);
      assert.equal(coarse.notes.length, 1);
      assert.equal(coarse.notes[0]!.contract, "each join is resolved by the sampling grid");
      assert.ok(coarse.notes[0]!.detail.includes("1.2500 mm"));
    }
  }
});

test("An asymmetric 0.2298 shoulder join keeps the left surface invariant while bilateral crotch stays coupled", () => {
  const ring = [[0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7]] as const;
  const rod = (axis: 0 | 1, radius: number, long: number, shiftX: number, half: number, detail: number): IHumanSkinSketch => {
    const at = (way: number, a: number, b: number): AutoMovieVector3Tuple =>
      axis === 1 ? [shiftX + a, way, b] : [shiftX + way, -a, b];
    return {
      half,
      detail,
      start: at(-long - radius / 2, 0, 0),
      end: at(long + radius / 2, 0, 0),
      rows: [-1, -0.5, 0, 0.5, 1].map((way) =>
        ring.map(([a, b]) => at(way * long, radius * a, radius * b)),
      ),
    };
  };
  const shoulderNode: IHumanSkinNode = {
    type: "union",
    radius: { share: 0.2298, of: ["arm"] },
    children: ["trunk", { type: "pair", radius: 0, child: "arm" }],
  };
  const build = (rightHalf: number, detail: number) => {
    const trunk = rod(1, 60, 120, 0, 60, detail);
    const arm = rod(0, 25, 60, 50, 50, detail);
    const sketches: Record<string, IHumanSkinSketch> = rightHalf === 50
      ? { trunk, arm }
      : { trunk, arm, "arm.right": { ...arm, half: rightHalf } };
    const composed = composeHumanSkin(shoulderNode, sketches);
    const distance = AutoMovieGeometryLoftAssembly.prepareDistance(composed.tree, composed.mirror);
    const radii: number[] = [];
    const walk = (node: AutoMovieGeometryLoftAssembly.INode): void => {
      if (node.type === "part") return;
      radii.push(node.radius);
      node.children.forEach(walk);
    };
    walk(composed.tree);
    const sampleSide = (sign: 1 | -1): number[] => {
      const out: number[] = [];
      for (let i = -4; i <= 4; ++i)
        out.push(distance([sign * (60 + 2 * i), 25 + 2 * i, 0]), distance([sign * (60 + 2 * i), 0, 25 + 2 * i]));
      return out;
    };
    return { composed, radii, left: sampleSide(1), right: sampleSide(-1) };
  };
  const symmetric = build(50, 2.5);
  assert.deepEqual(symmetric.composed.notes, []);
  assert.ok(nclose(symmetric.radii[0]!, 11.49, 1e-12));
  // Left and right readings agree within loft triangulation sagitta across the mirror plane.
  assert.ok(symmetric.left.every((value, i) => Math.abs(value - symmetric.right[i]!) < 1e-3));

  const finer = build(50, 1.25);
  assert.deepEqual(finer.composed.notes, []);
  assert.equal(finer.radii[0], symmetric.radii[0]);
  // Halving sampling cell size preserves the physical shoulder surface within loft chord tolerance.
  assert.ok(finer.left.every((value, i) => Math.abs(value - symmetric.left[i]!) < 0.05));

  const narrowRight = build(40, 2.5);
  assert.deepEqual(narrowRight.composed.notes, []);
  // Right outer join narrows to 0.2298 * 40 = 9.192 mm while left inner join stays 11.49 mm.
  assert.ok(nclose(narrowRight.radii[0]!, 9.192, 1e-12));
  assert.ok(nclose(narrowRight.radii[1]!, 11.49, 1e-12));
  // Left physical shoulder surface is bit-for-bit invariant to the right breadth edit.
  assert.deepEqual(narrowRight.left, symmetric.left);
  // Right physical shoulder surface reflects its own narrower blend width.
  assert.ok(narrowRight.right.some((value, i) => Math.abs(value - symmetric.right[i]!) > 0.1));

  // Unilateral ankle join inside a pair stays independent across sides while bilateral crotch stays coupled.
  const legsNode: IHumanSkinNode = {
    type: "pair",
    radius: { share: 0.0514, of: ["leg"] },
    child: { type: "union", radius: { share: 1.2117, of: ["foot"] }, children: ["leg", "foot"] },
  };
  const leg = rod(1, 30, 80, 40, 80, 2);
  const foot = rod(0, 12, 40, 40, 20, 2);
  const { tree: legsTree, notes: legsNotes } = composeHumanSkin(legsNode, {
    leg,
    "leg.right": { ...leg, half: 60 },
    foot,
    "foot.right": { ...foot, half: 15 },
  });
  assert.deepEqual(legsNotes, []);
  assert.equal(legsTree.type, "union");
  // Bilateral crotch follows the narrower right thigh (0.0514 * 60 = 3.084 mm).
  assert.ok(nclose(legsTree.radius, 0.0514 * 60, 1e-12));
  const [leftLeg, rightLeg] = legsTree.children;
  assert.ok(leftLeg?.type === "union" && rightLeg?.type === "union");
  // Left ankle keeps 1.2117 * 20 while right ankle uses 1.2117 * 15.
  assert.ok(nclose(leftLeg.radius, 1.2117 * 20, 1e-12));
  assert.ok(nclose(rightLeg.radius, 1.2117 * 15, 1e-12));
});

test("composeHumanSkin certifies whole-tree reflection across unpaired, asymmetric, cutter and explicit-pair counterexamples", () => {
  const ring = [[0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7]] as const;
  const shiftedBox = (shiftX: number, halfLenZ: number, detail: number = 2): IHumanSkinSketch => ({
    detail,
    half: 7,
    start: [shiftX, 0, -halfLenZ - 2],
    end: [shiftX, 0, halfLenZ + 2],
    rows: [-1, 0, 1].map((t) =>
      ring.map(([a, b]): AutoMovieVector3Tuple => [shiftX + 5 * a, 5 * b, t * halfLenZ]),
    ),
  });
  const central = shiftedBox(0, 12);
  const leftDigit = shiftedBox(10, 12);
  const rightDigitSym = shiftedBox(-10, 12);
  const rightDigitShort = shiftedBox(-10, 6);

  // 1. Symmetric isolated central carrier (no pair needed) certifies mirror = MIDDLE.
  const isolated = composeHumanSkin("base", { base: central });
  assert.ok(isolated.mirror !== undefined);

  // 2. Unpaired distinct left/right parts (no .right key) must NOT assume mirror = MIDDLE;
  // both symmetric and asymmetric unpaired cases retain full evaluation and both owners.
  const unpairedNode: IHumanSkinNode = { type: "union", radius: 0, children: ["base", "digitA", "digitB"] };
  const unpairedSym = composeHumanSkin(unpairedNode, { base: central, digitA: leftDigit, digitB: rightDigitSym });
  assert.equal(unpairedSym.mirror, undefined);
  const unpairedAsym = composeHumanSkin(unpairedNode, { base: central, digitA: leftDigit, digitB: rightDigitShort });
  assert.equal(unpairedAsym.mirror, undefined);

  // 3. Unrelated pair + asymmetric unpaired cutter disables mirror (disproving a pair-presence gate).
  const cutterNode: IHumanSkinNode = {
    type: "difference",
    radius: 0,
    children: [{ type: "union", radius: 0, children: ["base", { type: "pair", radius: 0, child: "digit" }] }, "cutter"],
  };
  const withAsymCutter = composeHumanSkin(cutterNode, {
    base: central,
    digit: leftDigit,
    cutter: shiftedBox(4, 5),
  });
  assert.equal(withAsymCutter.mirror, undefined);

  // 4. Explicit pair with shared sketch certifies mirror = MIDDLE; adding `.right` disables it.
  const pairNode: IHumanSkinNode = {
    type: "union",
    radius: 0,
    children: ["base", { type: "pair", radius: 0, child: "digit" }],
  };
  const pairSym = composeHumanSkin(pairNode, { base: central, digit: leftDigit });
  assert.ok(pairSym.mirror !== undefined);
  const pairAsym = composeHumanSkin(pairNode, { base: central, digit: leftDigit, "digit.right": shiftedBox(10, 6) });
  assert.equal(pairAsym.mirror, undefined);

  // 5. Row-mirrored sweep (start = reflect(end), rows[r] = reflect(rows[n-1-r]), like lips) certifies mirror = MIDDLE.
  const sweep: IHumanSkinSketch = {
    detail: 1,
    half: 20,
    start: [-20, 0, 0],
    end: [20, 0, 0],
    rows: [-10, 0, 10].map((x) =>
      [[x, 2, 1], [x, 0, 2], [x, -2, 1], [x, 0, -1]] as AutoMovieVector3Tuple[],
    ),
  };
  assert.ok(composeHumanSkin("lips", { lips: sweep }).mirror !== undefined);

  // 6. Asymmetric sharp corner or axial turn on a geometrically symmetric central ring disables mirror.
  assert.equal(
    composeHumanSkin("base", { base: { ...central, corners: [2] } }).mirror,
    undefined,
  );
  assert.ok(
    composeHumanSkin("base", { base: { ...central, corners: [2, 6] } }).mirror !== undefined,
  );
  assert.equal(
    composeHumanSkin("base", { base: { ...central, turns: [{ row: 1, points: [2] }] } }).mirror,
    undefined,
  );
  assert.ok(
    composeHumanSkin("base", { base: { ...central, turns: [{ row: 1, points: [2, 6] }] } }).mirror !== undefined,
  );
});
