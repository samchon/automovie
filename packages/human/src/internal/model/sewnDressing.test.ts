import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentSupport,
} from "@automovie/interface";
import { test } from "vitest";

const WIDTH: number = 0.3;
const HEIGHT: number = 0.2;

/** Synthetic moduli of a light woven sheet. */
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0, friction: 0.5,
};

/** A tube of two panels, its waist along `Y = 0`. */
const declaration: IAutoMovieGarmentDeclaration = {
  type: "garment", id: "tube", name: "tube",
  density: fabric.density,
  spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "waist", from: { x: WIDTH / 2, y: 0 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: -WIDTH / 2, y: 0 }, allowance: 0 },
      { id: "hem", from: { x: -WIDTH / 2, y: -HEIGHT }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: WIDTH / 2, y: -HEIGHT }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
  // Worn a quarter of a metre below its support's point.
  holds: [{ opening: "waist", level: -0.25 }],
};

/** An oval section of a limb: its centre, its half width and its depths before and behind. */
type Section = readonly [x: number, y: number, across: number, front: number, back: number];

/** Closed upright limbs through the given sections, from the lowest up. */
function body(sides: number, ...limbs: readonly (readonly Section[])[]): IAutoMovieGarmentSupport["wearer"] {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const limb of limbs) {
    const base: number = positions.length / 3;
    for (const [x, y, across, front, back] of limb)
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = 2 * Math.PI * i / sides;
        const depth: number = -AutoMovieGeometryMath.sin(angle);
        positions.push(x + across * AutoMovieGeometryMath.cos(angle), y, depth * (depth > 0 ? front : back));
      }
    const bottom: number = positions.length / 3;
    for (const [x, y] of [limb[0]!, limb[limb.length - 1]!]) positions.push(x, y, 0);
    const top: number = base + sides * (limb.length - 1);
    for (let i: number = 0; i < sides; ++i) {
      const next: number = (i + 1) % sides;
      for (let row: number = base; row < top; row += sides)
        indices.push(row + i, row + next, row + next + sides, row + i, row + next + sides, row + i + sides);
      indices.push(bottom, base + next, base + i, bottom + 1, top + i, top + next);
    }
  }
  return { positions, indices, joints: {} };
}

/** A closed upright prism of the given radius around the garment. */
function post(radius: number): IAutoMovieGarmentSupport["wearer"] {
  return body(12, [0.7, 1.2].map((y) => [0, y, radius, radius, radius]));
}

function tubeOnPost(stand: ReturnType<typeof post>): IAutoMovieDressing {
  return {
    type: "dressing", id: "stand",
    wearer: { type: "surface", positions: stand.positions, indices: stand.indices, joints: {} },
    layers: [{
      id: "tube", garment: declaration, color: "#124155",
      at: { x: 0, y: 1.25, z: 0 }, fabric, clearance: 0.002, stretch: 0.05,
    }],
  };
}

test("one fitting places the sewn tube once and draws the rows that follow the post", () => {
  const stand = post(0.06);
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  try {
    const result = compiler.model.product(tubeOnPost(stand), { type: "fittedLayers" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.equal(executions.filter((name) => name === "human.layers").length, 1);
    const { layers, scene, fit } = result.value;
    assert.deepEqual(layers.map(({ id }) => id), ["tube"]);
    assert.deepEqual(fit.layers.map(({ name }) => name), ["tube"]);
    const geometry = scene.parts.find(({ id }) => id === "layer.tube")?.geometry;
    assert.ok(geometry?.type === "mesh");
    const positions = layers[0]!.surface.mesh.positions;
    assert.deepEqual(Array.from(geometry.mesh.positions), Array.from(positions));
    const draw = new Float32Array(positions.length);
    const move = (points: ArrayLike<number>) => Float64Array.from(points, (v, i) => i % 3 === 1 ? v + 1 : v);
    const report = fit.update(move(stand.positions), [draw]);
    assert.ok(report.success, JSON.stringify(report));
    assert.deepEqual(draw, Float32Array.from(move(positions)));
    assert.ok(fit.update(stand.positions, [draw]).success);
    assert.deepEqual(draw, Float32Array.from(positions));
  } finally {
    compiler.close();
  }
});

test("sew a held tube around a post and preserve its rest placement on display", () => {
  const stand = post(0.06);
  const dressing = tubeOnPost(stand);
  const compiler = new AutoMovieCompiler();
  try {
    const fit = compiler.model.product(dressing, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    const positions = fit.value.layers[0]!.positions;
    const quarters = new Set<number>();
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < positions.length; i += 3) {
      low = Math.min(low, positions[i + 1]!);
      high = Math.max(high, positions[i + 1]!);
      quarters.add(Math.floor((AutoMovieGeometryMath.atan2(positions[i + 2]!, positions[i]!) / Math.PI + 1) * 2) % 4);
    }
    assert.equal(quarters.size, 4);
    assert.ok(Math.abs(low - (1 - HEIGHT)) < 0.005);
    assert.ok(Math.abs(high - 1) < 0.001);
    const draw = new Float32Array(positions.length);
    assert.ok(fit.value.update(stand.positions, [draw]).success);
    assert.deepEqual(draw, Float32Array.from(positions));
    // A quarter turn only permutes coordinates and changes signs, so
    // Float32 rounding commutes with this motion, including on both seams.
    function turn(xyz: ArrayLike<number>): Float64Array {
      return Float64Array.from(xyz, (value, i) =>
        i % 3 === 0 ? -xyz[i + 2]! : i % 3 === 2 ? xyz[i - 2]! : value);
    }
    const rotated = turn(stand.positions);
    const expected = Float32Array.from(turn(positions));
    for (let i = 0; i < 2; ++i) {
      draw.fill(12345);
      const report = fit.value.update(rotated, [draw]);
      assert.ok(report.success, JSON.stringify(report));
      assert.deepEqual(draw, expected);
    }
    assert.ok(fit.value.update(stand.positions, [draw]).success);
    assert.deepEqual(draw, Float32Array.from(positions));
  } finally {
    compiler.close();
  }
});

test("one faulty garment of three leaves the two others on the person in their own fabric", () => {
  const stand = post(0.06);
  const flat: IAutoMovieGarmentDeclaration = {
    ...declaration,
    pieces: declaration.pieces.slice(0, 1).map((piece) => ({
      ...piece,
      runs: piece.runs.map((run) => ({ ...run, opening: run.opening ?? run.id })),
    })),
    seams: [],
    holds: [],
  };
  // Three flat pieces before the post, one behind the other.
  const layer = (id: string, color: string, z: number) => ({
    id, garment: { ...flat, id, name: id }, color, at: { x: 0, y: 1, z }, fabric, clearance: 0.002, stretch: 0.05,
  });
  const dressing: IAutoMovieDressing = {
    type: "dressing", id: "stand",
    wearer: { type: "surface", positions: stand.positions, indices: stand.indices, joints: {} },
    layers: [
      layer("bib", "#ff0000", 0),
      { ...layer("ghost", "#0000ff", 0.1), clearance: 0 },
      { ...layer("apron", "#00ff00", 0.2), fabric: { ...fabric, id: "felt", thickness: 0.003 } },
    ],
  };
  const compiler = new AutoMovieCompiler();
  try {
    const layers = compiler.model.product(dressing, { type: "layers" });
    assert.ok(!layers.success);
    assert.deepEqual(layers.errors.map(({ path }) => path), ["$.layers[1].clearance"]);
    assert.deepEqual(layers.value?.map(({ id, support }) => [id, support.fabric.id]), [["bib", "sheet"], ["apron", "felt"]]);
    const fit = compiler.model.product(dressing, { type: "fit" });
    assert.deepEqual(fit.value?.layers.map(({ name, color }) => [name, color]),
      [["bib", { r: 1, g: 0, b: 0, a: 1, hex: "#ff0000" }], ["apron", { r: 0, g: 1, b: 0, a: 1, hex: "#00ff00" }]]);
    const scene = compiler.model.product(dressing, { type: "scene" });
    assert.deepEqual(scene.value?.parts.map(({ id }) => id), ["body.0", "layer.bib", "layer.apron"]);
    const fitted = compiler.model.product(dressing, { type: "fittedLayers" });
    assert.ok(!fitted.success);
    assert.equal(fitted.value, null);
    assert.deepEqual(fitted.errors.map(({ path }) => path), ["$.layers[1].clearance"]);
  } finally {
    compiler.close();
  }
});

test("a person whose only garment cannot be worn stands there without it, with the finding", () => {
  const stand = post(0.06);
  const dressing: IAutoMovieDressing = {
    type: "dressing", id: "stand",
    wearer: { type: "surface", positions: stand.positions, indices: stand.indices, joints: {} },
    layers: [{
      id: "tube", garment: declaration, color: "#124155",
      at: { x: 0, y: 1.25, z: 0 }, fabric, clearance: 0, stretch: 0.05,
    }],
  };
  const compiler = new AutoMovieCompiler();
  try {
    const dressed = compiler.model.product(dressing, { type: "dressed" });
    assert.ok(!dressed.success);
    assert.deepEqual(dressed.errors.map(({ path }) => path), ["$.layers[0].clearance"]);
    assert.deepEqual(dressed.value?.layers, []);
    assert.deepEqual(dressed.value?.body[0]!.positions, Array.from(stand.positions));
    const scene = compiler.model.product(dressing, { type: "scene" });
    assert.ok(!scene.success);
    assert.deepEqual(scene.value?.parts.map(({ id }) => id), ["body.0"]);
    const badColor = compiler.model.product({
      ...dressing,
      layers: [{ ...dressing.layers[0]!, clearance: 0.002, color: "red" }],
    }, { type: "fit" });
    assert.ok(!badColor.success);
    assert.equal(badColor.value, null);
    assert.deepEqual(badColor.errors.map(({ path }) => path), ["$.layers[0].color"]);
  } finally {
    compiler.close();
  }
});

test("a cuff is held round the one of two legs that its layer names", () => {
  const legs = body(12, ...[0, 0.5].map((x) => [0.7, 1.2].map((y): Section => [x, y, 0.06, 0.06, 0.06])));
  const compiler = new AutoMovieCompiler();
  try {
    const fit = compiler.model.product({
      type: "dressing", id: "legs",
      wearer: { type: "surface", positions: legs.positions, indices: legs.indices, joints: {} },
      layers: [{
        id: "tube", color: "#124155",
        garment: {
          ...declaration, holds: [{ opening: "cuff" }],
          pieces: declaration.pieces.map((piece) => ({
            ...piece, runs: piece.runs.map((run) => run.id === "waist" ? { ...run, opening: "cuff" } : run),
          })),
        },
        at: { x: 0.5, y: 1, z: 0 }, fabric, clearance: 0.002, stretch: 0.05,
      }],
    }, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    const { positions } = fit.value.layers[0]!;
    const across: number[] = Array.from(positions).filter((_, i) => i % 3 === 0);
    assert.ok(Math.min(...across) < 0.44 && Math.max(...across) > 0.56);
    assert.ok(Math.min(...across) > 0.06);
  } finally {
    compiler.close();
  }
});
