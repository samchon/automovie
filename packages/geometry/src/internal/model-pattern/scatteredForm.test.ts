import type { IAutoMovieModelShape, IAutoMovieModelShapePattern } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { convexForm } from "../model-form/convexForm";
import { drawnForm } from "../model-form/drawnForm";
import { modelForms } from "../model-form/modelForms";
import { identity } from "../rigid-transforms/transform/identity";
import { oneSidedArea } from "./oneSidedArea";
import { prepareScatterElement } from "./prepareScatterElement";
import { scatteredForm } from "./scatteredForm";

const soil = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

function forms(shape: IAutoMovieModelShape) {
  const result: ReturnType<typeof modelForms> = modelForms({ shape, physical: false });
  assert.ok(result.success);
  return result.value;
}

function scatter(shape: IAutoMovieModelShape, rule: IAutoMovieModelShapePattern.IScatter, id: string = "pebbles") {
  const form = scatteredForm(id, rule, forms(shape), () => ({
    element: { id: "soil", shape: { type: "convex", points: soil } }, frame: identity(), forms: [convexForm(soil)],
  }), identity);
  assert.ok(form.geometry.type === "mesh");
  return form.geometry.mesh;
}

const petal: IAutoMovieModelShape = { type: "sheet", outline: [{ x: -0.1, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.5 }] };

test("a bent and shaded element shares its rest corners across varied copies", () => {
  const source = forms(petal);
  const prepared = prepareScatterElement(source);
  const corners = prepared.corners;
  assert.equal(prepared.height, 0.5);
  const place: IAutoMovieModelShapePattern.IRosette = {
    type: "rosette", at: { part: null }, count: 4, divergence: 90,
    radius: { inner: 1, outer: 1 }, pitch: { inner: 30, outer: 30 },
  };
  const rule: IAutoMovieModelShapePattern.IScatter = {
    type: "scatter", seed: 3, place, vary: { bend: 40, tone: 0.5 }, shade: { cell: 1 },
  };
  for (const id of ["first", "next", "first"]) {
    const kept = scatteredForm(id, rule, source, () => assert.fail("Local axis"), identity, undefined, () => prepared);
    assert.equal(kept.geometry.type, "mesh");
    assert.deepEqual(kept.geometry.mesh, scatter(petal, rule, id));
    assert.equal(prepared.corners, corners);
  }
});

test("a horizontal triangle keeps its normals and refuses a bend without height", () => {
  const triangle = drawnForm({
    positions: [0, 0, 0, 0, 0, 1, 1, 0, 0], indices: [0, 1, 2],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0], uvs: null, skin: null,
  });
  const make = (bend: number) => scatteredForm("flat", {
    type: "scatter", seed: 3, vary: { bend }, place: {
      type: "rosette", at: { part: null }, count: 1,
      divergence: 0, radius: { inner: 0, outer: 0 }, pitch: { inner: 0, outer: 0 },
    },
  }, [triangle], () => { throw new Error("No supporting part"); }, identity);
  const { geometry } = make(0);
  assert.ok(geometry.type === "mesh");
  assert.deepEqual(geometry.mesh.normals, [0, 1, 0, 0, 1, 0, 0, 1, 0]);
  assert.throws(() => make(1e-13), /height/);
});

test("any element stands round an axis at the divergence, distance and pitch of the rosette", (): void => {
  const { positions } = scatter(petal, { type: "scatter", seed: 3, place: { type: "rosette", at: { part: null }, count: 4,
    divergence: 90, radius: { inner: 1, outer: 1 }, pitch: { inner: 90, outer: 90 } } });
  assert.equal(positions.length, 4 * 9);
  // A flat petal points away from the axis with its tip half a metre out of the circle of its bases.
  for (let i: number = 0; i < 4; ++i) {
    const tip: ArrayLike<number> = positions.slice(9 * i, 9 * i + 9);
    const reach: number = Math.max(...[0, 3, 6].map((k) => Math.hypot(tip[k]!, tip[k + 2]!)));
    assert.ok(Math.abs(reach - 1.5) < 1e-14);
    assert.ok([1, 4, 7].every((k) => Math.abs(tip[k]!) < 1e-14));
  }
});

test("a cover divides the area it bears by the element's one-sided area", (): void => {
  // A closed cube of side 0.1 counts half its six faces, an open petal its own area.
  assert.ok(Math.abs(oneSidedArea(forms({ type: "box", width: 0.1, height: 0.1, depth: 0.1 })) - 0.03) < 1e-16);
  assert.ok(Math.abs(oneSidedArea(forms(petal)) - 0.05) < 1e-16);
  // The cells of one L-shaped board hide the faces between them. Its outline is 0.8 m round and
  // 0.5 m deep, and each of its two sides holds 0.03 m².
  const board: IAutoMovieModelShape = { type: "extrusion", depth: 0.5, outer: [
    { x: 0, y: 0 }, { x: 0.2, y: 0 }, { x: 0.2, y: 0.1 }, { x: 0.1, y: 0.1 }, { x: 0.1, y: 0.2 }, { x: 0, y: 0.2 },
  ] };
  assert.ok(Math.abs(oneSidedArea(forms(board)) - (0.8 * 0.5 + 2 * 0.03) / 2) < 1e-15);
  // Only the slope of the tetrahedron, of area sqrt(3) / 2, bears copies.
  const mesh = scatter(petal, { type: "scatter", seed: 3, place: { type: "cover", part: "soil", index: 1, pitch: 0 } });
  assert.equal(mesh.positions.length, 9 * Math.ceil(Math.sqrt(3) / 2 / 0.05));
});

test("a tone darkens whole copies, and a variation belongs to the part", (): void => {
  const rule: IAutoMovieModelShapePattern.IScatter = { type: "scatter", seed: 3, vary: { tone: 0.5, size: 0.2 },
    place: { type: "rosette", at: { part: null }, count: 5, divergence: 137.5,
      radius: { inner: 0, outer: 1 }, pitch: { inner: 0, outer: 80 } } };
  const mesh = scatter(petal, rule);
  for (let i: number = 0; i < 5; ++i) {
    const own: number[] = Array.from(mesh.colors!.slice(9 * i, 9 * i + 9));
    assert.ok(own[0]! > 0.5 && own[0]! <= 1 && own.every((c) => c === own[0]));
  }
  assert.deepEqual(scatter(petal, rule), mesh);
  assert.notDeepEqual(scatter(petal, rule, "shells"), mesh);
  assert.throws(() => scatter(petal, { ...rule, vary: { tone: 1.5 } }), /variation/);
});

test("a cover without its cuts bears a blade by its true area, and copies refuse what no mesh can hold", (): void => {
  const blade: IAutoMovieModelShape = { type: "blade", length: 1, rows: 1, bend: 90,
    widths: [{ at: 0, width: 0.1 }, { at: 1, width: 0.1 }] };
  const { positions, indices } = scatter(blade, { type: "scatter", seed: 12,
    place: { type: "cover", part: "soil", index: 1, pitch: 0 } });
  // The slope's area is sqrt(3) / 2 and a blade's 0.1.
  assert.equal(indices!.length, 9 * 6);
  for (let start: number = 0; start < positions.length; start += 12) {
    // The middle of a base lies on the slope x + y + z = 1.
    const sum: number = [0, 1, 2, 3, 4, 5].reduce((s, k) => s + positions[start + k]! / 2, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12);
  }
  assert.throws(() => scatter(petal, { type: "scatter", seed: 1, place: { type: "rosette", at: { part: null },
    count: 0xffffffff, divergence: 90, radius: { inner: 0, outer: 0 }, pitch: { inner: 0, outer: 0 } } }), /vertex count/);
});

test("a copy bends further along its own height and takes the light of what stands above it", (): void => {
  const place: IAutoMovieModelShapePattern.IRosette = { type: "rosette", at: { part: null }, count: 1,
    divergence: 0, radius: { inner: 0, outer: 0 }, pitch: { inner: 0, outer: 0 } };
  const strip: IAutoMovieModelShape = { type: "sheet",
    outline: [{ x: -0.1, y: 0 }, { x: 0.1, y: 0 }, { x: 0.1, y: 1 }, { x: -0.1, y: 1 }] };
  const profile = scatter(strip, { type: "scatter", seed: 3, place, vary: { bend: 40 } });
  const bent = profile.positions;
  const tips = [0, 1, 2, 3].map((k) => ({ y: bent[3 * k + 1]!, z: bent[3 * k + 2]! })).filter(({ y }) => y > 0.1);
  assert.equal(tips.length, 2);
  // The chord of an arc of length 1 that turns by a is 2 sin(a / 2) / a, and leans by a / 2.
  const { y, z } = tips[0]!;
  const turn: number = 2 * Math.atan2(-z, y);
  assert.ok(Math.abs(turn) <= 40 * Math.PI / 180);
  const normals = profile.normals;
  assert.ok(normals);
  for (let i = 0; i < bent.length; i += 3) {
    const at = bent[i + 1]! > 0.1 ? turn : 0;
    // Bent normals are perpendicular to the local tangent, including at the foot.
    assert.ok(Math.abs(normals[i + 1]! * Math.cos(at) - normals[i + 2]! * Math.sin(at)) < 1e-12);
    assert.ok(Math.abs(Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!) - 1) < 1e-12);
  }
  assert.ok(Math.abs(Math.hypot(y, z) - 2 * Math.sin(turn / 2) / turn) < 1e-12);
  // Two level sheets of 0.2 m² at one place: neither shades the other in a column of 1 m².
  const flat: IAutoMovieModelShapePattern.IScatter = { type: "scatter", seed: 3, shade: { cell: 1 },
    place: { ...place, count: 2, pitch: { inner: 90, outer: 90 } } };
  assert.ok(Array.from(scatter(strip, flat).colors!).every((c) => c === 1));
  assert.throws(() => scatter(strip, { ...flat, shade: { cell: Number.MIN_VALUE } }), /shade cell/);
});

test("a cover over a non-convex support keeps its copies and forwards the finding", (): void => {
  const sheet = forms({
    type: "sheet",
    outline: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 0, y: 1 }],
  });
  const told: string[] = [];
  const form = scatteredForm(
    "moss",
    { type: "scatter", seed: 3, place: { type: "cover", part: "panel", index: 1, pitch: 0 } },
    forms(petal),
    () => ({ element: { id: "panel", shape: { type: "sheet", outline: [] } }, frame: identity(), forms: sheet }),
    identity,
    (reason) => told.push(reason),
  );
  assert.ok(form.geometry.type === "mesh" && form.geometry.mesh.positions.length > 0);
  assert.equal(told.length, 1);
  assert.match(told[0]!, /without convex cells/);
});

test("scatters 256 placements of a 32-vertex element cleanly with bent and tinted controls (#8094)", (): void => {
  // 32-vertex open quad strip (16 rows x 2 columns = 32 vertices, 30 triangles).
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < 16; ++row) {
    const y: number = row / 15;
    positions.push(-0.05, y, 0, 0.05, y, 0);
    normals.push(0, 0, 1, 0, 0, 1);
    uvs.push(0, y, 1, y);
    if (row < 15) {
      const a: number = 2 * row;
      indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  const element = drawnForm({ positions, normals, uvs, indices, skin: null });
  const basePlace: IAutoMovieModelShapePattern.IRosette = {
    type: "rosette",
    at: { part: null },
    count: 256,
    divergence: 137.5,
    radius: { inner: 0.2, outer: 1.2 },
    pitch: { inner: 10, outer: 75 },
  };
  const plain = scatteredForm("fronds", { type: "scatter", seed: 11, place: basePlace }, [element], () => {
    throw new Error("no support");
  }, identity);
  assert.ok(plain.geometry.type === "mesh");
  assert.equal(plain.geometry.mesh.positions.length, 256 * 32 * 3);
  assert.equal(plain.geometry.mesh.normals?.length, 256 * 32 * 3);
  assert.equal(plain.geometry.mesh.uvs?.length, 256 * 32 * 2);
  assert.equal(plain.geometry.mesh.indices?.length, 256 * 90);
  // Every rotated normal remains unit length.
  for (let k: number = 0; k < plain.geometry.mesh.normals!.length; k += 3) {
    const len: number = Math.hypot(
      plain.geometry.mesh.normals![k]!,
      plain.geometry.mesh.normals![k + 1]!,
      plain.geometry.mesh.normals![k + 2]!,
    );
    assert.ok(Math.abs(len - 1) < 1e-12);
  }
  // Bent + tinted control preserves deterministic colors and bends every tip along height.
  const styled = scatteredForm(
    "fronds-styled",
    { type: "scatter", seed: 11, vary: { bend: 35, tone: 0.4, size: 0.2 }, place: basePlace },
    [element],
    () => {
      throw new Error("no support");
    },
    identity,
  );
  assert.ok(styled.geometry.type === "mesh");
  assert.equal(styled.geometry.mesh.colors?.length, 256 * 32 * 3);
  assert.notDeepEqual(styled.geometry.mesh.positions, plain.geometry.mesh.positions);
  for (let i: number = 0; i < 256; ++i) {
    const c0: number = styled.geometry.mesh.colors![i * 96]!;
    assert.ok(c0 >= 0.6 && c0 <= 1);
  }
});
