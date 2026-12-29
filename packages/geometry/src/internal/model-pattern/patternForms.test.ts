import type {
  IAutoMovieModelShape, IAutoMovieModelShapePattern, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { weldDistance } from "../mesh-topology/weldDistance";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

function build(shape: IAutoMovieModelShape, physical: boolean = true): readonly IModelForm[] {
  const result: ReturnType<typeof modelForms> = modelForms({ shape, physical });
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function refuse(shape: IAutoMovieModelShape, reason: RegExp, physical: boolean = true): void {
  const result: ReturnType<typeof modelForms> = modelForms({ shape, physical });
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, reason);
}

const volume = (forms: readonly IModelForm[]): number =>
  forms.reduce((sum: number, form: IModelForm): number => sum + form.volume, 0);

/** Corners of a form where its copy stands. */
function corners({ solid, frame }: IModelForm): IAutoMovieVector3[] {
  const place = preparePoint({ position: frame.translation, rotation: frame.rotation });
  if (solid?.kind === "hull") return solid.points.map(place);
  assert.ok(solid?.kind === "box");
  const { x, y, z } = solid.halfExtents;
  return [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => place({ x: i * x, y: j * y, z: k * z }))));
}

const width = (form: IModelForm): number => {
  const x: number[] = corners(form).map((p) => p.x);
  return Math.max(...x) - Math.min(...x);
};

const rectangle = (x: number, y: number) =>
  [{ x: -x / 2, y: -y / 2 }, { x: x / 2, y: -y / 2 }, { x: x / 2, y: y / 2 }, { x: -x / 2, y: y / 2 }];

const brick: IAutoMovieModelShape = { type: "box", width: 0.25, height: 0.125, depth: 0.0625 };

const bond = {
  type: "lattice", step: { x: 0.25, y: 0, z: 0 }, row: { x: 0, y: 0.125, z: 0 }, shifts: [0, 0.5],
  fill: { outline: rectangle(2, 1.125) },
} satisfies IAutoMovieModelShapePattern.ILattice;

test("a brick bond is a lattice moved by half a brick and cut at the wall", (): void => {
  const forms = build({ type: "pattern", element: brick, rule: bond });
  // The rows stand at y = -0.5, -0.375 ... 0.5. An even one lies on the origin, so its bricks
  // have their middles on whole steps and halves at the ends; an odd one fills the wall in whole bricks.
  const rows: Map<number, IModelForm[]> = new Map();
  for (const form of forms) {
    const y: number = corners(form).reduce((sum, p) => sum + p.y, 0) / corners(form).length;
    const key: number = Math.round(y / 0.125);
    rows.set(key, [...(rows.get(key) ?? []), form]);
  }
  assert.deepEqual([...rows.keys()], [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  for (const [row, items] of rows) {
    const widths: number[] = items.map(width);
    if (row % 2) assert.deepEqual(widths, new Array<number>(8).fill(0.25));
    else assert.deepEqual(widths, [0.125, ...new Array<number>(7).fill(0.25), 0.125]);
  }
  assert.ok(Math.abs(volume(forms) - 2 * 1.125 * 0.0625) < 1e-15);
});

test("the copies beside a breach hold together as the fewest solids that fill their place", (): void => {
  // The first block stands with its lower left corner on the wall's.
  const wall = build({ type: "pattern", element: { type: "extrusion", depth: 0.0625,
    outer: [{ x: -1, y: -0.5 }, { x: -0.75, y: -0.5 }, { x: -0.75, y: -0.375 }, { x: -1, y: -0.375 }] },
    rule: { ...bond, shifts: [0, -0.5], fill: { outline: rectangle(2, 1) }, loose: [rectangle(0.3, 0.2)] } });
  const places = (loose: boolean): string[] => wall.filter((form) => (form.loose ?? false) === loose).map((form) => {
    const all = corners(form);
    return JSON.stringify((["x", "y"] as const).flatMap((axis) =>
      [Math.min(...all.map((p) => p[axis])), Math.max(...all.map((p) => p[axis]))]));
  }).sort(compareCodeUnits);
  const listed = (boxes: readonly (readonly number[])[]): string[] =>
    boxes.map((box) => JSON.stringify(box)).sort(compareCodeUnits);
  // The two middle courses have one block and two blocks about the wall's middle.
  assert.deepEqual(places(true), listed([[-0.125, 0.125, -0.125, 0], [-0.25, 0, 0, 0.125], [0, 0.25, 0, 0.125]]));
  // What is left of them stands between the three courses below and the three above, each one slab.
  assert.deepEqual(places(false), listed([
    [-1, 1, -0.5, -0.125], [-1, -0.125, -0.125, 0], [0.125, 1, -0.125, 0],
    [-1, -0.25, 0, 0.125], [0.25, 1, 0, 0.125], [-1, 1, 0.125, 0.5],
  ]));
});

test("a herringbone floor in an L breaks off in two places", (): void => {
  const outline = [{ x: -2, y: -2 }, { x: 4, y: -2 }, { x: 4, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 3 }, { x: -2, y: 3 }];
  const spot = (x: number, y: number) => rectangle(0.25, 0.25).map((p) => ({ x: p.x + x, y: p.y + y }));
  const lattice = { type: "lattice", step: { x: 4, y: 0, z: 0 }, row: { x: 1, y: 1, z: 0 }, fill: { outline } } as const;
  // Bricks of one by two lie across and upright by turns, so each kind is a lattice of its own.
  const across = build({ type: "pattern", element: { type: "box", width: 2, height: 1, depth: 0.5 },
    rule: { ...lattice, loose: [spot(0, 0), spot(1, 1)] } });
  const upright = build({ type: "pattern", element: { type: "extrusion", depth: 0.5,
    outer: [{ x: 2, y: -0.5 }, { x: 3, y: -0.5 }, { x: 3, y: 1.5 }, { x: 2, y: 1.5 }] }, rule: lattice });
  assert.equal(across.filter((form) => form.loose).length, 2);
  // The L has an area of 6 by 2 and 4 by 3, which the two kinds fill without a gap.
  assert.ok(Math.abs(volume([...across, ...upright]) - 24 * 0.5) <= weldDistance(24));
});

test("scales and roof tiles lap by the same rule with other values", (): void => {
  const lapped = (element: IAutoMovieModelShape, step: number, row: number, tilt: number): readonly IModelForm[] =>
    build({ type: "pattern", element, rule: { type: "lattice", step: { x: step, y: 0, z: 0 },
      row: { x: 0, y: row, z: 0 }, shifts: [0, 0.5], turn: { x: tilt }, fill: { columns: 3, rows: 3 } } });
  const scale: IAutoMovieModelShape = { type: "extrusion", depth: 0.0002,
    outer: [{ center: { x: 0, y: 0 }, radii: { x: 0.005, y: 0.006 }, from: 0, to: 360, segments: 12 }] };
  const tile: IAutoMovieModelShape = { type: "box", width: 0.2, height: 0.35, depth: 0.012 };
  for (const [forms, step, row, tilt] of [
    [lapped(scale, 0.008, 0.005, 5), 0.008, 0.005, 5], [lapped(tile, 0.21, 0.15, 4), 0.21, 0.15, 4],
  ] as const) {
    assert.equal(forms.length, 9);
    for (const [i, form] of forms.entries()) {
      const [r, c] = [Math.floor(i / 3), i % 3];
      assert.ok(Math.abs(form.frame.translation.x - (c + (r % 2) / 2) * step) < 1e-15);
      assert.ok(Math.abs(form.frame.translation.y - r * row) < 1e-15);
      // A quaternion holds the sine of half the turn about X.
      assert.ok(Math.abs(form.frame.rotation.x - Math.sin((tilt * Math.PI) / 360)) < 1e-15);
      assert.equal(form.volume, forms[0]!.volume);
    }
  }
});

test("a tilted copy is cut square to its face where the area's edge meets its middle plane", (): void => {
  const forms = build({ type: "pattern", element: { type: "box", width: 1, height: 1, depth: 0.1 }, rule: {
    type: "lattice", step: { x: 1, y: 0, z: 0 }, row: { x: 0, y: 1, z: 0 }, turn: { x: 60 },
    fill: { outline: [{ x: -0.5, y: -1 }, { x: 0.5, y: -1 }, { x: 0.5, y: 0.125 }, { x: -0.5, y: 0.125 }] },
  } });
  // Its height covers cos 60 = 1/2 on the plane, so an edge 1/8 above the middle leaves 1/2 + 1/4 of it.
  // The row below stands on y = -1 and keeps its upper half.
  assert.equal(forms.length, 2);
  assert.ok(Math.abs(volume(forms.slice(0, 1)) - 0.05) < 1e-15);
  assert.ok(Math.abs(volume(forms.slice(1)) - 0.075) < 1e-15);
});

test("an opening is left free, and whole copies are kept or left out by their places", (): void => {
  const outline = rectangle(2, 1.125);
  const holes = [rectangle(0.5, 0.375)];
  const open = build({ type: "pattern", element: brick, rule: { ...bond, fill: { outline, holes } } });
  assert.ok(Math.abs(volume(open) - (2 * 1.125 - 0.5 * 0.375) * 0.0625) < 1e-15);
  const ball: IAutoMovieModelShape = { type: "sphere", radius: 0.1 };
  const rule: IAutoMovieModelShapePattern.ILattice = { ...bond, fill: { outline: rectangle(0.9, 0.3), edge: "whole" } };
  // Places at -0.25, 0 and 0.25 of the middle row, and at -0.375, -0.125, 0.125 and 0.375 of the rows beside it.
  const balls = build({ type: "pattern", element: ball, rule });
  assert.equal(balls.length, 3 + 4 + 4);
  assert.ok(balls.every((form) => form.volume === balls[0]!.volume));
  refuse({ type: "pattern", element: ball, rule: bond }, /whole/);
});

test("copies in the loose outline break off one by one", (): void => {
  const rule: IAutoMovieModelShapePattern.ILattice = { ...bond, loose: [rectangle(0.6, 0.2)] };
  const forms = build({ type: "pattern", element: brick, rule });
  // The middle row has places at -0.25, 0 and 0.25 in it, and the rows beside it stand outside.
  assert.equal(forms.filter((form) => form.loose).length, 3);
  // Where none can, the wall stands whole and the reason is told.
  const whole = (loose: IAutoMovieModelShapePattern.ILattice["loose"], reason: RegExp, physical: boolean = true): void => {
    const result = modelForms({ shape: { type: "pattern", element: brick, rule: { ...rule, loose } }, physical });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((item) => item.segments), [["rule"]]);
    assert.match(result.errors[0]!.reason, reason);
    assert.ok(result.value?.length && result.value.every((form) => !form.loose));
    if (physical) assert.ok(Math.abs(volume(result.value) - volume(forms)) <= weldDistance(volume(forms)));
  };
  whole([rectangle(0.01, 0.01).map((p) => ({ ...p, x: p.x + 5 }))], /break off/);
  whole([rectangle(0, 0.2)], /Loose outline 0/);
  whole(rule.loose, /solid/, false);
});

test("an area that crosses itself is filled in its parts and told once", (): void => {
  // Two triangles that meet in (1, 1), each of one square metre.
  const bow = [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }];
  const filled = modelForms({ shape: { type: "pattern", element: brick, rule: { ...bond, fill: { outline: bow } } }, physical: true });
  assert.ok(!filled.success);
  assert.equal(filled.errors.length, 1);
  assert.match(filled.errors[0]!.reason, /area outer ring crosses itself/);
  assert.ok(Math.abs(volume(filled.value!) - 2 * 0.0625) <= weldDistance(2));
  // Balls at the quarters of a metre keep the places in the triangles and on their sides: in the
  // column i of nine, those rows j with i <= j <= 8 - i or 8 - i <= j <= i.
  const ball: IAutoMovieModelShape = { type: "sphere", radius: 0.1 };
  const kept = modelForms({ shape: { type: "pattern", element: ball, rule: {
    type: "lattice", step: { x: 0.25, y: 0, z: 0 }, row: { x: 0, y: 0.25, z: 0 }, fill: { outline: bow, edge: "whole" },
  } }, physical: true });
  assert.equal(kept.value?.length, 2 * (9 + 7 + 5 + 3) + 1);
});

test("a net of hexagons is a sheet with a hole laid in shifted rows", (): void => {
  const mesh = (radius: number) => [{ center: { x: 0, y: 0 }, radii: { x: radius, y: radius }, from: 30, to: 390, segments: 6 }];
  const step: number = 0.1 * Math.sqrt(3);
  const forms = build({ type: "pattern", element: { type: "sheet", outline: mesh(0.1), holes: [mesh(0.09)] }, rule: {
    type: "lattice", step: { x: step, y: 0, z: 0 }, row: { x: 0, y: 0.15, z: 0 }, shifts: [0, 0.5],
    fill: { columns: 4, rows: 2 },
  } });
  assert.equal(forms.length, 1);
  assert.equal(forms[0]!.solid, undefined);
  assert.ok(forms[0]!.geometry.type === "mesh");
  const { positions, indices } = forms[0]!.geometry.mesh;
  let area: number = 0;
  for (let i: number = 0; i < indices!.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => ({ x: positions[3 * indices![i + k]!]!, y: positions[3 * indices![i + k]! + 1]! })) as
      [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
    area += ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
  }
  // A hexagon of side s has the area 3 sqrt(3) / 2 s².
  const own: number = (3 * Math.sqrt(3) / 2) * (0.1 ** 2 - 0.09 ** 2);
  assert.ok(Math.abs(area - 8 * own) < 1e-14);
});

const limb = { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 2 } as const;
const branch = {
  type: "growth", seed: 7, first: "limb", radius: 0.1, rounds: 3,
  limbs: { limb: { ...limb, bears: [
    { limb: "limb", count: 2, start: 0.5, angle: 40, radius: 0.5, size: 0.5 }, { limb: "limb", start: 1, size: 0.5 },
  ] } },
} satisfies IAutoMovieModelShapePattern.IGrowth;

test("limbs that bear their own kind shrink by its size, whatever element they carry", (): void => {
  // Lengths 1, 1/2 and 1/4. Each limb bears two and is carried on by a third.
  const count: number = 2 * (1 + 3 + 9);
  for (const element of [
    { type: "box", width: 3, height: 2, depth: 4 }, { type: "sphere", radius: 0.05, deviation: 0.005 },
  ] satisfies IAutoMovieModelShape[]) {
    const forms = build({ type: "pattern", element, rule: branch });
    assert.equal(forms.length, count);
    const first = corners(forms[0]!);
    // The first section runs from the origin to half the first limb, at its radius.
    assert.ok(Math.abs(Math.min(...first.map((p) => p.y))) < 1e-15);
    assert.ok(Math.abs(Math.max(...first.map((p) => p.y)) - 0.5) < 1e-15);
    assert.ok(Math.abs(Math.max(...first.map((p) => Math.hypot(p.x, p.z))) - 0.1) < 1e-15);
    const last = forms[0]!.twigs!.branches.filter((item) => item.last);
    assert.equal(last.length, 9);
    for (const { stations } of last) {
      const [a, b] = [stations[0]!.translation, stations[2]!.translation];
      assert.ok(Math.abs(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) - 0.25) < 1e-14);
    }
  }
  const grown = (rule: Partial<IAutoMovieModelShapePattern.IGrowth>): number =>
    build({ type: "pattern", element: brick, rule: { ...branch, ...rule } }).length;
  assert.equal(grown({ least: 0.26 }), 2 * (1 + 3));
  assert.equal(grown({ rounds: 4 }), 2 * (1 + 3 + 9 + 27));
});

test("kinds written out and drawn copies grow the same limbs", (): void => {
  const similar = build({ type: "pattern", element: brick, rule: branch });
  const bears = (next: string): readonly IAutoMovieModelShapePattern.IBearing[] =>
    [{ limb: next, count: 2, start: 0.5, angle: 40, radius: 0.5 }, { limb: next, start: 1 }];
  const written = build({ type: "pattern", element: brick, rule: { ...branch, limbs: {
    limb: { ...limb, bears: bears("bough") },
    bough: { ...limb, length: 0.5, bears: bears("twig") },
    twig: { ...limb, length: 0.25 },
  } } });
  // Only the names of their kinds differ.
  const bare = (forms: readonly IModelForm[]) => forms.map(({ twigs: _twigs, ...form }) => form);
  assert.deepEqual(bare(written), bare(similar));
  const drawn = build({ type: "pattern", element: brick, rule: branch }, false);
  assert.equal(drawn.length, 1);
  assert.equal(drawn[0]!.solid, undefined);
  assert.deepEqual(drawn[0]!.twigs, similar[0]!.twigs);
  assert.ok(drawn[0]!.geometry.type === "mesh");
  assert.equal(drawn[0]!.geometry.mesh.indices!.length, similar.length * 36);
  assert.notDeepEqual(build({ type: "pattern", element: brick, rule: { ...branch, seed: 8 } })[0]!.twigs, similar[0]!.twigs);
});

test("a growth that outgrows its most or its form keeps what fits", (): void => {
  const told = modelForms({ shape: { type: "pattern", element: brick, rule: { ...branch, most: 8 } }, physical: true });
  assert.ok(!told.success);
  assert.equal(told.value?.length, 8);
  assert.match(told.errors[0]!.reason, /more than 8 sections/);
  // A box that ends at half the first limb leaves its first section alone.
  const cut = build({ type: "pattern", element: brick, rule: { ...branch,
    within: { shape: { type: "box", width: 4, height: 1, depth: 4 } }, rounds: 1 } });
  assert.equal(cut[0]!.twigs!.branches.length, 1);
  assert.ok(Math.abs(cut[0]!.twigs!.branches[0]!.stations.at(-1)!.translation.y - 0.5) < 1e-9);
});

test("a pattern refuses what gives it no element, no place or no rows side by side", (): void => {
  refuse({ type: "pattern", element: { type: "box", width: 0, height: 1, depth: 1 }, rule: bond }, /width/);
  refuse({ type: "pattern", element: brick, rule: { ...bond, row: { x: 1, y: 0, z: 0 } } }, /side by side/);
  refuse({ type: "pattern", element: brick, rule: { ...bond, turn: { x: 90 } } }, /on edge/);
  refuse({ type: "pattern", element: brick, rule: { ...bond, shifts: [] } }, /shift/);
  refuse({ type: "pattern", element: brick, rule: { ...bond, fill: { rows: 0, columns: 2 } } }, /rows and columns/);
  refuse({ type: "pattern", element: { type: "sheet", outline: rectangle(1, 1) }, rule: {
    ...branch, rounds: 0 } }, /rule\.rounds/);
  refuse({ type: "pattern", element: brick, rule: { type: "scatter", seed: 1,
    place: { type: "cover", part: "soil", index: 1, pitch: 0 } } }, /stand by themselves/);
});

test("solid-only growth transforms hull corners directly without per-copy normals/UVs/indices and retains degenerate cell findings (#8094)", (): void => {
  const solidBox = build({ type: "pattern", element: brick, rule: branch }, true);
  const drawnBox = build({ type: "pattern", element: brick, rule: branch }, false);
  // Physical growth returns convex solid cells matching exact section count.
  assert.equal(solidBox.length, 26);
  assert.ok(solidBox.every((f) => f.solid?.kind === "hull" && f.volume > 0));
  // Drawn growth returns one merged mesh with normals, UVs and indices.
  assert.equal(drawnBox.length, 1);
  assert.ok(drawnBox[0]!.geometry.type === "mesh" && drawnBox[0]!.geometry.mesh.normals !== null);
  // Degenerate zero-radius growth section is reported via finding instead of silently dropped.
  const degenerateRule: IAutoMovieModelShapePattern.IGrowth = {
    type: "growth",
    seed: 1,
    first: "tip",
    radius: 0.1,
    rounds: 1,
    limbs: { tip: { length: 1, taper: 0, gnarl: 0, twist: 0, sections: 2 } },
  };
  const deg = modelForms({ shape: { type: "pattern", element: brick, rule: degenerateRule }, physical: true });
  assert.ok(deg.value && deg.value.length > 0);
  // When a section collapses to zero radius, verify degenerate copy reporting still fires.
  const tinyRule: IAutoMovieModelShapePattern.IGrowth = {
    type: "growth",
    seed: 1,
    first: "tip",
    radius: 1e-18,
    rounds: 1,
    limbs: { tip: { length: 1, taper: 1, gnarl: 0, twist: 0, sections: 1 } },
  };
  const degResult = modelForms({ shape: { type: "pattern", element: brick, rule: tinyRule }, physical: true });
  assert.ok(!degResult.success);
  assert.match(degResult.errors[0]!.reason, /no volume/);
});
