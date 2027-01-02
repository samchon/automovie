import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import assert from "node:assert/strict";

const outline = [
  { point: [-0.1, -0.1] as const, corner: true },
  { point: [0.1, -0.1] as const, corner: true },
  { point: [0.1, 0.1] as const, corner: true },
  { point: [-0.1, 0.1] as const, corner: true },
];
const sections = [{ station: 0, outline }, { station: 2, outline }];
const size = { width: 0.4, height: 0.6, depth: 0.2 };
const mesh = {
  positions: [0, 0, 0, 0.3, 0, 0, 0, 0.2, 0, 0, 0, 0.1],
  indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3],
  normals: null, uvs: null, skin: null,
};
const body = { form: { type: "mesh" as const, mesh }, offset: { x: 0.2 } };
const profile = [{ x: 0.25, y: 0 }, { x: 0.25, y: 0.6 }];
const start = { x: 0, y: 0, z: 0 };
const toward = { x: 1, y: 0, z: 0 };
const tube = { start, radius: 0.02, runs: [{ toward, length: 0.3 }] };
const sweep = {
  correspondence: "parameter" as const,
  spine: { points: [start, { x: 0, y: 1, z: 0 }], normal: toward },
  stations: [{ at: 0, section: { type: "polygon" as const, points: [
    { x: -0.1, y: -0.1 }, { x: 0.1, y: -0.1 }, { x: 0, y: 0.1 },
  ] } }],
};

export const SKETCH_OPERATIONS = [
  ["AC12:Sketch.section", "Sketch", "section", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.section(2, outline), { station: 2, outline });
  }],
  ["AC12:Sketch.loft", "Sketch", "loft", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.loft(sections), { type: "loft", name: "profile", axis: { type: "level", origin: null }, loops: [{ name: "outer", sections }] });
  }],
  ["AC12:Sketch.mesh", "Sketch", "mesh", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.mesh(mesh), { type: "mesh", mesh });
  }],
  ["AC12:Sketch.group", "Sketch", "group", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.group([body]), { type: "group", bodies: [body] });
  }],
  ["AC12:Sketch.bevel", "Sketch", "bevel", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.bevel({ ...size, inset: 0.04 }), { type: "bevel", ...size, inset: 0.04 });
  }],
  ["AC12:Sketch.padded", "Sketch", "padded", "along=x", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.padded({ ...size, along: "x", round: 0.02, corner: 0.01 }), { type: "padded", ...size, along: "x", round: 0.02, corner: 0.01 });
  }],
  ["AC12:Sketch.revolve", "Sketch", "revolve", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.revolve(profile, { from: 0, to: 90 }), { type: "revolve", profile, arc: { from: 0, to: 90 } });
  }],
  ["AC12:Sketch.sweep", "Sketch", "sweep", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.sweep(sweep), { type: "sweep", sweep });
  }],
  ["AC12:Sketch.tube", "Sketch", "tube", "default", () => {
    assert.deepEqual(AutoMovieArchetypeSketch.tube(tube), { type: "tube", ...tube });
  }],
] as const;
