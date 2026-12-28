import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";
import { test } from "vitest";

import type { UpdateDressing } from "./UpdateDressing";
import { bindDressingFit } from "./bindDressingFit";
import { coverDressing } from "./coverDressing";
import { placeDressingLayers } from "./placeDressingLayers";

/** A square of skin 1 m wide that faces +Z. */
const skin: IAutoMovieModelProducts["wearer"] = {
  positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3], joints: {},
};
const cut: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
  density: 1, holds: [], sites: [], folds: [], overlays: [],
  placements: { panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } } },
  topology: {
    flat: [{ x: 0.3, y: 0.1 }, { x: 0.8, y: 0.1 }, { x: 0.8, y: 0.6 }],
    panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
    masses: [1 / 24, 1 / 24, 1 / 24], seams: [], rims: [],
  },
};
const layers = ["shirt", "jacket", "coat"].map(
  (id, i): IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> => ({
    id, garment: { type: "reference", target: "garment", id: "cut" }, color: "#ff0000",
    fabric: { id: "synthetic", density: 1, thickness: 0.002, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0.5 },
    at: { x: 0, y: 0, z: 0.01 * (i + 1) }, clearance: 0.001, stretch: 0.01,
  }));

test("a body and three layers move together, and every pair keeps its gap", (): void => {
  const placed = placeDressingLayers(skin, layers, [cut, cut, cut], {});
  assert.ok(placed.success);
  const fit = bindDressingFit(skin, layers, placed.value, undefined, undefined, undefined, AutoMoviePhysicsGarment);
  assert.ok(fit.success);
  const buffers = layers.map(() => new Float32Array(9));
  for (let frame: number = 0; frame <= 8; ++frame) {
    const [s, c] = [AutoMovieGeometryMath.sin(frame / 5), AutoMovieGeometryMath.cos(frame / 5)];
    const posed: number[] = [];
    for (let i: number = 0; i < 12; i += 3) {
      const [x, y] = [skin.positions[i]!, skin.positions[i + 1]!];
      posed.push(c * x + frame, y, -s * x);
    }
    const report: IAutoMovieGarmentStretchFit.IReport = fit.value.update(posed, buffers, true);
    assert.ok(report.success, JSON.stringify(report.findings));
    assert.deepEqual(report.contacts!.map(({ inner, outer }) => [inner, outer]), [
      [null, "shirt"], [null, "jacket"], ["shirt", "jacket"],
      [null, "coat"], ["shirt", "coat"], ["jacket", "coat"],
    ]);
    // A cloth 2 mm thick takes 1 mm off for itself and 1 mm for a cloth beneath it.
    for (const [i, gap] of [0.009, 0.019, 0.008, 0.029, 0.018, 0.008].entries())
      assert.ok(Math.abs(report.contacts![i]!.gap - gap) < 1e-6, `${frame} ${i}: ${report.contacts![i]!.gap}`);
    // The same pose again returns the same report, and one that is only drawn measures none.
    assert.deepEqual(fit.value.update(posed, buffers, true), report);
    posed[0]! -= 1e-3;
    assert.equal("contacts" in fit.value.update(posed, buffers), false);
    assert.equal(fit.value.update(posed, buffers, true).contacts!.length, 6);
  }
});

test("binding reads each declared name once despite omissions and preserves the first colour", () => {
  const panel = linedPanel("front", 1 / 8, 1);
  for (const n of [32, 64]) {
    let reads = 0;
    const stated = Array.from({ length: n }, (_, i) => ({
      ...layers[0]!, id: String(i), color: "#123456",
    }));
    const placed = stated.filter((_, i) => i !== 2).reverse().map((item) => placedPieces(item, [[panel, 1 / 64]]));
    const declarations = [...stated, { ...stated[0]!, color: "#abcdef" }].map((item) => ({
      ...item, get id() { ++reads; return item.id; },
    }));
    assert.ok(bindDressingFit(skin, declarations, [], undefined).success);
    assert.equal(reads, 0);
    const result = bindDressingFit(skin, declarations, placed, undefined);
    assert.ok(result.success);
    assert.equal(reads, n + 1);
    assert.deepEqual(result.value.layers.map(({ name }) => name), placed.map(({ id }) => id));
    assert.equal(result.value.layers.at(-1)!.color.hex, "#123456");
  }
});

/** Two right triangles of side 1/8 m in separate parts of the square. */
function linedPanel(id: string, x: number, plies: number, thickness?: number): IAutoMovieGarmentPanel {
  const points = [{ x, y: 1 / 8 }, { x: x + 1 / 8, y: 1 / 8 }, { x, y: 1 / 4 }];
  return {
    id, grain: { x: 0, y: 1 }, plies,
    edges: points.map((from, i) => ({
      id: "edge" + i, points: [from, points[(i + 1) % 3]!], allowance: 0,
    })),
    ...(thickness !== undefined && { fabric: { ...layers[0]!.fabric, id: "felt", thickness } }),
  };
}

/** Place disjoint pieces at fixed heights to test the post-placement report alone. */
function placedPieces(
  declaration: typeof layers[number],
  pieces: readonly (readonly [IAutoMovieGarmentPanel, number])[],
): IAutoMovieModelProducts.ILayer {
  const panels = pieces.map(([panel]) => panel);
  const flat = panels.flatMap((panel) => panel.edges.map(({ points }) => points[0]!));
  const positions = pieces.flatMap(([panel, z]) => panel.edges.flatMap(({ points }) => [points[0]!.x, points[0]!.y, z]));
  const indices = [...flat.keys()];
  const plies = panels.flatMap((panel) => Array<number>(3).fill(panel.plies!));
  return {
    id: declaration.id, origin: { x: 0, y: 0, z: 0 }, support: declaration, stance: [],
    cut: {
      ...cut, pattern: { panels },
      topology: {
        ...cut.topology!, flat, plies, indices, particles: indices, masses: plies.map((p) => p / 384),
        panels: panels.flatMap(({ id }) => [id, id, id]),
      },
    },
    surface: {
      domain: declaration.id, step: 0,
      mesh: { positions, indices, normals: null, uvs: null, skin: null }, bounds: null,
    },
  };
}

const pair = layers.slice(0, 2).map((source) => ({
  ...source, clearance: 1 / 128, fabric: { ...source.fabric, thickness: 2 / 1024 },
}));

test("one and two layers keep the same skin gaps when the outer cloth is added or removed", (): void => {
  for (const count of [1, 2, 1]) {
    const clothes = layers.slice(0, count);
    const placed = placeDressingLayers(skin, clothes, clothes.map(() => cut), {});
    assert.ok(placed.success);
    const fit = bindDressingFit(skin, clothes, placed.value, undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fit.success);
    const draw = clothes.map(() => new Float32Array(9));
    const result = fit.value.update(skin.positions, draw, true);
    assert.ok(result.success, JSON.stringify(result.findings));
    assert.deepEqual(result.contacts!.map(({ inner, outer }) => [inner, outer]), count === 1
      ? [[null, "shirt"]]
      : [[null, "shirt"], [null, "jacket"], ["shirt", "jacket"]]);
    for (const [i, gap] of (count === 1 ? [0.009] : [0.009, 0.019, 0.008]).entries())
      assert.ok(Math.abs(result.contacts![i]!.gap - gap) < 1e-6);
    assert.deepEqual(fit.value.update(skin.positions, draw, true), result);
  }
});

test("a reduced support keeps its extra distance outside each local half thickness", (): void => {
  checkReducedSupport(false);
});

test("a closed support keeps the reduction allowance outside an entire stack", (): void => {
  checkReducedSupport(true);
});

test("an unpaired duplicate face keeps its finding beside independent panels through repair", (): void => {
  const sheet = placedPieces(pair[0]!, [
    [linedPanel("left", 1 / 8, 1), 0], [linedPanel("right", 5 / 8, 3), 0],
  ]);
  const piece = cut.placements.panel!;
  const cloth = { ...sheet.cut, placements: { left: piece, right: piece } };
  const inner = { ...pair[0]!, at: { x: 0, y: 0, z: 1 / 16 }, gravity: { x: 0, y: 0, z: 0 } };
  const outer = { ...pair[1]!, at: { x: 0, y: 0, z: 1 / 2 } };
  function read(indices: ArrayLike<number>) {
    return placeDressingLayers(
      { ...skin, indices }, [inner, outer], [cloth, cut], {}, undefined, AutoMoviePhysicsGarment, [], 0,
    );
  }
  const damaged = [...Array.from(skin.indices), 0, 1, 2];
  const before = read(skin.indices);
  const invalid = read(damaged);
  const after = read(skin.indices);
  const repeated = read(damaged);
  assert.ok(before.success, JSON.stringify(before));
  assert.ok(!invalid.success, JSON.stringify(invalid));
  assert.deepEqual(invalid.value.map(({ id }) => id), [inner.id, outer.id]);
  assert.deepEqual(invalid.errors.map(({ segments }) => segments), [["layers", 0]]);
  assert.match(invalid.errors[0]!.reason, /wearer\.indices/u);
  assert.deepEqual(invalid.value[1], before.value[1]);
  assert.deepEqual(after, before);
  assert.deepEqual(repeated, invalid);
});

function checkReducedSupport(closed: boolean): void {
  // The flat grid reduces to the same plane. Both calls give the solver
  // 9/1024 m for plain cloth, for different reasons. Only the first
  // reserves 8/1024 m for the possible difference from the drawn skin.
  const side = 16;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let y = 0; y <= side; ++y) for (let x = 0; x <= side; ++x) {
    positions.push(x / side, y / side, 0);
    if (x === side || y === side) continue;
    const a = y * (side + 1) + x;
    indices.push(a, a + 1, a + side + 1, a + 1, a + side + 2, a + side + 1);
  }
  if (closed) {
    // Cap the grid with an oppositely wound floor and pair every edge
    // around the perimeter. The two cloths still land on the same plane.
    const offset = positions.length / 3;
    positions.push(...positions.map((v, i) => i % 3 === 2 ? -1 / 4 : v));
    for (let i = 0, end = indices.length; i < end; i += 3)
      indices.push(offset + indices[i]!, offset + indices[i + 2]!, offset + indices[i + 1]!);
    const row = side + 1;
    function wall(a: number, b: number): void {
      indices.push(b, a, a + offset, b, a + offset, b + offset);
    }
    for (let i = 0; i < side; ++i) {
      wall(i, i + 1);
      wall(side + i * row, side + (i + 1) * row);
      wall(side * row + i + 1, side * row + i);
      wall((i + 1) * row, i * row);
    }
  }
  const sheet = placedPieces(pair[0]!, [
    [linedPanel("plain", 1 / 8, 1), 0], [linedPanel("stack", 5 / 8, 9), 0],
  ]);
  const panel = cut.placements.panel!;
  const cloth = { ...sheet.cut, placements: { plain: panel, stack: panel } };
  const requests: Parameters<typeof AutoMoviePhysicsGarment.wear>[1][] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    wear(given, support, left, under) {
      requests.push(support);
      return AutoMoviePhysicsGarment.wear(given, support, left, under);
    },
  };
  function settle(wearer: IAutoMovieModelProducts["wearer"], clearance: number, deviation: number) {
    const layer = {
      ...pair[0]!, clearance, at: { x: 0, y: 0, z: 1 / 32 }, gravity: { x: 0, y: 0, z: -10 },
    };
    const answer = placeDressingLayers(wearer, [layer], [cloth], {}, undefined, solver, [], deviation);
    const heights = Array.from(answer.value[0]?.surface.mesh.positions ?? []).filter((_, i) => i % 3 === 2);
    return { heights, errors: answer.success ? [] : answer.errors, warnings: answer.warnings ?? [] };
  }
  const reduced = settle({ positions, indices, joints: {} }, 1 / 1024, 8 / 1024);
  const full = settle(requests[0]!.wearer, 9 / 1024, 0);
  const details = JSON.stringify({
    reduced, full,
    requests: requests.map(({ wearer, clearance, deviation }) => ({
      rows: wearer.positions.length / 3, clearance, deviation,
    })),
  });
  assert.equal(requests.length, 2, details);
  assert.ok(requests[0]!.wearer.positions.length < positions.length / 2, details);
  assert.deepEqual(requests[0]!.wearer, requests[1]!.wearer, details);
  assert.deepEqual(requests.map((request) => request.clearance), [9 / 1024, 9 / 1024], details);
  assert.deepEqual(requests.map((request) => request.deviation), [8 / 1024, undefined], details);
  for (const [result, stack] of [[reduced, 17], [full, 9]] as const) {
    assert.deepEqual(result.errors, [], details);
    assert.equal(result.heights.length, 6, details);
    for (const [row, height] of result.heights.entries()) {
      const minimum = (row < 3 ? 9 : stack) / 1024;
      // A resting sheet must clear its support and stay within one base
      // thickness of it, as in the independent stationary support check.
      assert.ok(height >= minimum && height <= minimum + pair[0]!.fabric.thickness, details);
    }
  }
}

for (const [material, plies, thickness, gap] of [
  ["one ply", 1, undefined, 1],
  ["three plies", 3, undefined, -1],
  ["one thick ply", 1, 6 / 1024, -1],
] as const) {
  test(`placement checks the intervening cloth with ${material}`, (): void => {
    const declarations = pair.map((source, i) => ({
      ...source, at: { x: 0, y: 0, z: (128 + 3 * i) / 1024 },
    }));
    const inner = placedPieces(pair[0]!, [[linedPanel("panel", 1 / 8, plies, thickness), 0]]);
    const outer = placedPieces(pair[1]!, [[linedPanel("panel", 1 / 8, 1), 0]]);
    const placed = placeDressingLayers(skin, declarations, [inner.cut, outer.cut], {});
    assert.equal(placed.success, gap > 0);
    if (placed.success) assert.deepEqual(placed.value.map(({ id }) => id), ["shirt", "jacket"]);
    else assert.deepEqual(placed.errors.map(({ segments }) => segments), [["layers", 1]]);
  });

  test(`a contact includes the inner panel's own thickness with ${material}`, (): void => {
    const inner = placedPieces(pair[0]!, [[linedPanel("panel", 1 / 8, plies, thickness), 128 / 1024]]);
    const outer = placedPieces(pair[1]!, [[linedPanel("panel", 1 / 8, 1), 131 / 1024]]);
    const fit = bindDressingFit(skin, pair, [inner, outer], undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fit.success);
    const buffers = [new Float32Array(9), new Float32Array(9)];
    const plain = fit.value.update(skin.positions, buffers);
    const report = fit.value.update(skin.positions, buffers, true);
    const { contacts, ...rest } = report;
    assert.deepEqual(rest, plain);
    assert.deepEqual(fit.value.update(skin.positions, buffers, true), report);
    assert.deepEqual(contacts?.map(({ inner, outer }) => [inner, outer]),
      [[null, "shirt"], [null, "jacket"], ["shirt", "jacket"]]);
    // The midplanes are 3 units apart. Each 2-unit ply fills one unit
    // toward its neighbour. Allow one binary64 step at metre scale.
    assert.ok(nclose(contacts![2]!.gap, gap / 1024, Number.EPSILON), JSON.stringify(report));
    assert.ok(nclose(contacts![0]!.gap, (gap > 0 ? 127 : 125) / 1024, Number.EPSILON));
    assert.equal(report.success, gap > 0);
  });
}


test("a coverage failure keeps the placed layer and reports its signed gap at the measured face", (): void => {
  const declaration = layers[0]!;
  const panel = linedPanel("front", 1 / 8, 1);
  const neutral = {
    positions: [1 / 8, 1 / 8, 0, 1 / 4, 1 / 8, 0, 1 / 8, 1 / 4, 0],
    indices: [0, 1, 2],
    joints: { base: { x: 0, y: 0, z: 0 }, top: { x: 0, y: 1, z: 0 } },
  };
  for (const distance of [1 / 64, 0, -1 / 64, 1 / 16]) {
    const placed = [placedPieces(declaration, [[panel, distance]])];
    const result = coverDressing({
      neutral, declared: [declaration], placed, vertices: undefined,
      coverage: {
        standoff: { minimum: 0.02, maximum: 0.025 },
        regions: [
          { name: "front", by: [declaration.id], parts: [
            { bounds: [{ type: "beyond", from: ["base"], to: ["top"], share: 0 }] },
          ] },
          { name: "missing", by: ["absent"], parts: [
            { bounds: [{ type: "beyond", from: ["base"], to: ["top"], share: 0 }] },
          ] },
        ],
      },
    }, AutoMoviePhysicsGarment);
    assert.ok(!result.success);
    assert.equal(result.value.layers, placed);
    assert.ok(result.value.report);
    const { regions, findings = [] } = result.value.report;
    const gap = distance === 1 / 16 ? null : distance;
    assert.equal(regions[0]!.required, 1 / 128);
    assert.equal(regions[0]!.uncovered, 1 / 128);
    assert.deepEqual(regions[0]!.bare!.at, { x: 1 / 6, y: 1 / 6, z: 0 });
    assert.ok(regions[0]!.bare!.gap === gap);
    assert.equal(regions[1]!.reason, "No layer covers the requested region.");
    const detail = gap === null ? "no nearby cloth along the normal" : `signed cloth gap ${gap} m`;
    assert.equal(result.errors.at(-1)!.reason, [
      ...findings,
      "front: uncovered 0.0078125, unresolved 0 square metres. Required 0.0078125 square metres.",
      `Largest uncovered face at (${1 / 6}, ${1 / 6}, 0) m, ${detail}.`,
      "Skin triangle 0, standoff [0.02, 0.025] m, hollow depth 0 m, maximum for outward-facing cloth 0.025 m. " +
        "Rows 0, 1, 2 (3 selected), 0.0078125 square metres uncovered. The triangle centre is in the uncovered area. " +
        (gap === null ? "No nearby cloth face on the normal." : "shirt triangle 0 faces out with a limit of 0.025 m."),
      "Layer origins: shirt (0, 0, 0) m. Draw from rest.",
      "No layer covers the requested region.",
    ].join(" "));
  }
});

test("a repeated draw keeps the failed face and the limit with the pose that produced them", (): void => {
  const declaration = layers[0]!;
  const panel = linedPanel("front", 1 / 8, 1);
  const neutral = {
    positions: [1 / 8, 1 / 8, 0, 1 / 4, 1 / 8, 0, 1 / 8, 1 / 4, 0],
    indices: [0, 1, 2],
    joints: { base: { x: 0, y: 0, z: 0 }, top: { x: 0, y: 1, z: 0 } },
  };
  const bound = bindDressingFit(neutral, [declaration], [placedPieces(declaration, [[panel, 1 / 32]])], {
    standoff: { minimum: 0, maximum: 1 / 64 },
    regions: [{ name: "front", by: [declaration.id], parts: [
      { bounds: [{ type: "beyond", from: ["base"], to: ["top"], share: 0 }] },
    ] }],
  }, undefined, undefined, AutoMoviePhysicsGarment);
  assert.ok(bound.success);
  const update: UpdateDressing = bound.value.update;
  const buffers = [new Float32Array(9)];
  const first = update(neutral.positions, buffers);
  assert.equal(first.regions[0]!.uncovered, 1 / 128);
  const moved = neutral.positions.map((value, i) => i % 3 === 0 ? value + 1 : value);
  const details: string[] = [];
  for (const pose of [neutral.positions, moved, moved, neutral.positions]) {
    details[1] = "stale";
    buffers[0]!.fill(0);
    const report = update(pose, buffers, false, undefined, details);
    assert.equal(report.regions[0]!.bare!.gap, 1 / 32);
    assert.equal(buffers[0]![0], pose[0]);
    assert.equal(details.length, 1);
    assert.match(details[0]!, /shirt triangle 0 faces out with a limit of 0\.015625 m/u);
    assert.ok(details[0]!.endsWith(pose === neutral.positions ? "Draw from rest." : "Draw from translation."));
    details[0] = "changed by a reader";
    if (pose === neutral.positions) assert.deepEqual(report, first);
  }
});

for (const reverse of [false, true]) {
  test(`a farther thick face sets the minimum drawn gap, reverse order ${reverse}`, (): void => {
    const left = linedPanel("left", 1 / 8, 1);
    const right = linedPanel("right", 5 / 8, 5);
    const rows: [IAutoMovieGarmentPanel, number][] = [[left, 132 / 1024], [right, 130 / 1024]];
    const inner = placedPieces(pair[0]!, reverse ? rows.reverse() : rows);
    const outer = placedPieces(pair[1]!, [
      [left, 137 / 1024], [linedPanel("right", 5 / 8, 1), 137 / 1024],
    ]);
    const fit = bindDressingFit(skin, pair, [inner, outer], undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fit.success);
    const report = fit.value.update(skin.positions, [new Float32Array(18), new Float32Array(18)], true);
    assert.ok(report.success, JSON.stringify(report));
    const contact = report.contacts![2]!;
    // The left pair leaves 3/1024 m and the right one 1/1024 m.
    // Coordinates and gaps are dyadic. Allow one binary64 step at 1 m.
    assert.ok(nclose(contact.gap, 1 / 1024, Number.EPSILON), JSON.stringify(contact));
    assert.ok(contact.at.x >= 5 / 8 && contact.at.x <= 3 / 4);
    assert.ok(nclose(contact.at.z, 137 / 1024, Number.EPSILON));
  });
}

for (const inside of [true, false]) {
  test(`a turned rim retains its mean thickness at an open corner, inside ${inside}`, (): void => {
    // The two nearest corners differ by 3/1024 horizontally and 4/1024
    // vertically. Their centres are 5/1024 apart. Only one panel has a hem.
    const points = [1 / 8, 1 / 4 + 3 / 1024];
    const hems = [1, 3, 5];
    const placed = pair.map((layer, i) => {
      const piece = placedPieces(layer, [
        [linedPanel("tab", points[i]!, 1), (128 + 4 * i) / 1024],
      ]);
      const flat = piece.cut.topology!;
      return { ...piece, cut: { ...piece.cut, topology: {
        ...flat, particles: [2, 0, 1], ...((i === 0) === inside && { plies: hems }),
      } } };
    });
    const answer = bindDressingFit(skin, pair, placed, undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(answer.success);
    hems.fill(1);
    const buffers = pair.map(() => new Float32Array(9));
    const plain = answer.value.update(skin.positions, buffers);
    const report = answer.value.update(skin.positions, buffers, true);
    assert.ok(report.success, JSON.stringify(report));
    const { contacts, ...rest } = report;
    assert.deepEqual(rest, plain);
    assert.deepEqual(answer.value.update(skin.positions, buffers, true), report);
    const contact = contacts![2]!;
    // Half the three-ply face and half the plain one take 4/1024 m.
    // Allow one binary64 step on the metre-wide support.
    assert.ok(nclose(contact.gap, 1 / 1024, Number.EPSILON), JSON.stringify(contact));
    assert.ok(nclose(contact.at.x, points[1]!, Number.EPSILON));
    assert.ok(nclose(contact.at.y, 1 / 8, Number.EPSILON));
    assert.ok(nclose(contact.at.z, 132 / 1024, Number.EPSILON));
  });
}

test("a moving obstacle checks the local ply count on each side of a panel diagonal", (): void => {
  const input = { ...pair[0]!, clearance: 1 / 1024, at: { x: 0, y: 0, z: 1 / 8 } };
  const flat = [
    { x: 1 / 8, y: 1 / 8 }, { x: 1 / 4, y: 1 / 8 },
    { x: 1 / 4, y: 1 / 4 }, { x: 1 / 8, y: 1 / 4 },
  ];
  const piece = {
    ...cut, topology: {
      ...cut.topology!, flat, indices: [0, 1, 2, 0, 2, 3], particles: [0, 1, 2, 3],
      panels: flat.map(() => "panel"), plies: [1, 1, 1, 7], masses: [4, 1, 4, 3].map((n) => n / 384),
    },
  };
  // The tab lies 2/1024 m above one face, far from the other. The
  // required clearance is 1/1024 on the thin side and 3/1024 on the hem.
  function support(x: number, y: number) {
    const z = 130 / 1024;
    const mesh = {
      positions: [x, y, z, x + 1 / 128, y, z, x, y + 1 / 128, z], indices: [0, 1, 2],
      normals: null, uvs: null, skin: null,
    };
    return { ...skin, obstacles: [{ id: "tab", closed: false, mesh }] };
  }
  const thin = support(7 / 32, 5 / 32);
  const hem = support(5 / 32, 7 / 32);
  const ready = placeDressingLayers(thin, [input], [piece], {});
  assert.ok(ready.success);
  const near = placeDressingLayers(hem, [input], [piece], {});
  assert.ok(!near.success);
  assert.deepEqual(near.value, ready.value);
  assert.deepEqual(near.errors.map(({ segments }) => segments), [["layers", 0]]);
  assert.match(near.errors[0]!.reason, /0\.0009765625 m of clearance from tab/u);
  const fit = bindDressingFit(thin, [input], ready.value, undefined, undefined, undefined, AutoMoviePhysicsGarment);
  assert.ok(fit.success);
  function check(body: typeof thin) {
    return fit.value.update(skin.positions, [new Float32Array(12)], true,
      new Map([["tab", body.obstacles[0]!.mesh.positions]]));
  }
  const clear = check(thin);
  assert.ok(clear.success, JSON.stringify(clear));
  const failed = check(hem);
  assert.equal(failed.success, false);
  assert.deepEqual(failed.findings, [input.id + ": " + near.errors[0]!.reason]);
  assert.deepEqual(check(thin), clear);
});

test("a layer that crosses the one beneath it is reported below zero", (): void => {
  // The jacket is the smaller patch, so all of it lies over the shirt.
  const small: IAutoMovieGarmentCut = { ...cut, topology: {
    ...cut.topology!, flat: [{ x: 0.6, y: 0.2 }, { x: 0.7, y: 0.2 }, { x: 0.7, y: 0.3 }],
  } };
  const placed = placeDressingLayers(skin, layers.slice(0, 2), [cut, small], {});
  assert.ok(placed.success);
  const [shirt, jacket] = placed.value;
  // Its last corner hangs 5 mm under the shirt.
  jacket!.surface.mesh.positions[8] = 0.005;
  const fit = bindDressingFit(skin, layers.slice(0, 2), [shirt!, jacket!], undefined, undefined, undefined,
    AutoMoviePhysicsGarment);
  assert.ok(fit.success);
  const report = fit.value.update(skin.positions, [new Float32Array(9), new Float32Array(9)], true);
  assert.equal(report.success, false);
  const contact = report.contacts!.find(({ inner }) => inner === "shirt")!;
  assert.ok(Math.abs(contact.gap + 0.007) < 1e-6, `${contact.gap}`);
  assert.ok(Math.abs(contact.at.z - 0.005) < 1e-6);
  assert.equal(fit.value.update(skin.positions, [new Float32Array(9), new Float32Array(9)], true).contacts!.length, 3);
});

test("the solver carries a sewn garment over a skin that bends, and without one this is told", (): void => {
  const placed = placeDressingLayers(skin, layers.slice(0, 1), [cut], {});
  assert.ok(placed.success);
  // A garment of two pieces is sewn.
  const sewn = placed.value.map((layer) => ({
    ...layer, cut: { ...layer.cut, pattern: { ...layer.cut.pattern, panels: [linedPanel("panel", 1 / 8, 1), linedPanel("other", 3 / 8, 1)] } },
  }));
  const bent: number[] = Array.from(skin.positions, (value, i) => i === 2 ? value + 0.01 : value);
  const update = (solver?: typeof AutoMoviePhysicsGarment): IAutoMovieGarmentStretchFit.IReport => {
    const fit = bindDressingFit(skin, layers.slice(0, 1), sewn, undefined, undefined, undefined, solver);
    assert.ok(fit.success);
    return fit.value.update(bent, [new Float32Array(9)]);
  };
  assert.ok(update(AutoMoviePhysicsGarment).success);
  assert.match(update().findings!.join(), /needs a solver/u);
});

for (const folded of [true, false]) {
  test(`a single ${folded ? "folded" : "buttoned"} piece keeps its cloth constraints when the support bends`, (): void => {
    // A patch spanning the diagonal of the support. Its fold is along
    // that diagonal, or its free corners are joined by a fastener.
    const flat = [
      { x: 1 / 4, y: 1 / 4 }, { x: 3 / 8, y: 1 / 4 },
      { x: 3 / 8, y: 3 / 8 }, { x: 1 / 4, y: 3 / 8 },
    ];
    const panel: IAutoMovieGarmentPanel = {
      id: "panel", grain: { x: 0, y: 1 },
      edges: flat.map((from, i) => ({ id: "edge" + i, allowance: 0, points: [from, flat[(i + 1) % 4]!] })),
    };
    const indices = [0, 1, 2, 0, 2, 3];
    const input = { ...pair[0]!, fastened: folded ? [] : ["button"] };
    const positions = flat.flatMap(({ x, y }) => [x, y, 1 / 32]);
    const chart: IAutoMovieModelProducts.ILayer = {
      id: input.id, support: input, stance: [], origin: { x: 0, y: 0, z: 0 },
      cut: {
        ...cut, pattern: { panels: [panel] },
        folds: folded ? [{ id: "fold", panel: panel.id, points: [flat[0]!, flat[2]!], degrees: 90 }] : [],
        closures: folded ? [] : [{
          id: "button", left: { panel: panel.id, point: flat[1]! }, right: { panel: panel.id, point: flat[3]! },
        }],
        topology: {
          ...cut.topology!, flat, indices, panels: flat.map(() => panel.id), particles: [0, 1, 2, 3],
          masses: [2 / 384, 1 / 384, 2 / 384, 1 / 384],
          folds: folded ? [{ id: "fold", degrees: 90, edges: [[0, 2]] }] : [],
          closures: folded ? [] : [{ id: "button", left: 1, right: 3 }],
        },
      },
      surface: {
        domain: input.id, step: 0, bounds: null, mesh: { positions, indices, uvs: null, normals: null, skin: null },
      },
    };
    const bindings: IAutoMovieGarmentSolver.ICarried["ties"][] = [];
    const solver: IAutoMovieGarmentSolver = {
      ...AutoMoviePhysicsGarment,
      prepareCarrying(source) {
        const result = AutoMoviePhysicsGarment.prepareCarrying(source);
        if (!result.success) return result;
        const carrier = result.value;
        return { ...result, value: {
          ...carrier,
          bind(cloth) { bindings.push(cloth.ties); return carrier.bind(cloth); },
        } };
      },
    };
    const fit = bindDressingFit(skin, [input], [chart], undefined, undefined, undefined, solver);
    assert.ok(fit.success);
    const buffer = new Float32Array(positions.length);
    const bent = Array.from(skin.positions, (v, i) => i === 2 ? 1 / 128 : v);
    const report = fit.value.update(bent, [buffer], true);
    assert.deepEqual(bindings, [folded ? [] : [[1, 3]]], JSON.stringify(report));
    assert.deepEqual(report.contacts?.map(({ outer }) => outer), [input.id]);
    assert.notDeepEqual(buffer, Float32Array.from(positions));
    const drawn = buffer.slice();
    assert.equal(fit.value.update(bent, []).success, false);
    assert.deepEqual(fit.value.update(bent, [buffer], true), report);
    assert.deepEqual(buffer, drawn);
    assert.equal(bindings.length, 1);
  });
}

test("carrying holds both ends of each supported run and the depth of its band", (): void => {
  const source = pair[0]!;
  const bent = Array.from(skin.positions, (v, i) => i === 2 ? 1 / 128 : v);
  const observed: number[][] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareCarrying(surface) {
      const result = AutoMoviePhysicsGarment.prepareCarrying(surface);
      if (!result.success) return result;
      return { ...result, value: {
        ...result.value,
        bind(cloth) {
          observed.push([...cloth.held].sort((a, b) => a - b));
          return result.value.bind(cloth);
        },
      } };
    },
  };
  const runs = [
    ["band", "free", "free"], ["free", "free", "band"], ["band", "band", "band"],
    ["band", "free", "free"], ["band", "free", "free"],
  ];
  const side = 1 / 8;
  const depths = [undefined, undefined, undefined, side / 2, side];
  for (const [i, names] of runs.entries()) {
    const panel = linedPanel("tab", side, 1);
    const piece = placedPieces(source, [[{
      ...panel, edges: panel.edges.map((edge, j) => ({ ...edge, opening: names[j]! })),
    }, 1 / 32]]);
    const depth = depths[i];
    const cut = {
      ...piece.cut, holds: [{ opening: "band", ...(depth !== undefined && { depth }) }],
      topology: { ...piece.cut.topology!, rims: [{ particles: [0, 1, 2], names }] },
    };
    const fit = bindDressingFit(skin, [source], [{ ...piece, cut }], undefined, undefined, undefined, solver);
    assert.ok(fit.success);
    const buffer = new Float32Array(9);
    const first = fit.value.update(bent, [buffer], true);
    const drawn = buffer.slice();
    assert.equal(fit.value.update(bent, []).success, false);
    assert.deepEqual(fit.value.update(bent, [buffer], true), first);
    assert.deepEqual(buffer, drawn);
  }
  // Each name belongs to a segment. The third corner is exactly one
  // side length from the first segment, and belongs only to the full band.
  assert.deepEqual(observed, [[0, 1], [0, 2], [0, 1, 2], [0, 1], [0, 1, 2]]);
});

test("neutral and carried contact use the original signed skin seam without welding the other side", (): void => {
  const rest: Float64Array = Float64Array.from([...Array.from(skin.positions), 0, 0, 0, 1, 1, 0]);
  const wearer: IAutoMovieModelProducts["wearer"] = {
    positions: rest, indices: [0, 1, 2, 4, 5, 3], joints: {},
    physicalVertices: {
      sources: [{ domain: "sheet", id: 0 }, { domain: "sheet", id: 2 }, { domain: "sheet", id: 0 }],
      vertices: [0, null, 1, null, 2, 1],
    },
  };
  const placed: ReturnType<typeof placeDressingLayers> = placeDressingLayers(wearer, pair, [cut, cut], {});
  assert.ok(placed.success);
  const held: IAutoMovieModelProducts.ILayer[] = placed.value.map((
    layer: IAutoMovieModelProducts.ILayer,
  ): IAutoMovieModelProducts.ILayer => ({ ...layer, cut: { ...layer.cut, holds: [{ opening: "rim" }] } }));
  const observed: number[][] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareGap(props: Parameters<IAutoMovieGarmentSolver["prepareGap"]>[0]): ReturnType<IAutoMovieGarmentSolver["prepareGap"]> {
      assert.equal(props.inner.incidence, "indices");
      observed.push(Array.from(props.inner.indices));
      const measure: ReturnType<IAutoMovieGarmentSolver["prepareGap"]> = AutoMoviePhysicsGarment.prepareGap(props);
      return (outer: IAutoMovieGarmentSolver.ISurface): ReturnType<typeof measure> => {
        assert.equal(outer.incidence, "indices");
        return measure(outer);
      };
    },
  };
  const fit: ReturnType<typeof bindDressingFit> = bindDressingFit(wearer, pair, held, undefined, undefined, undefined, solver);
  assert.ok(fit.success);
  const buffers: Float32Array[] = [new Float32Array(9), new Float32Array(9)];
  const bent: Float64Array = rest.slice();
  bent[2] = 1 / 128;
  bent[14] = 1 / 128;
  for (const pose of [rest, bent]) {
    assert.ok(fit.value.update(pose, buffers, false).success);
    const report: IAutoMovieGarmentStretchFit.IReport = fit.value.update(pose, buffers, true);
    assert.ok(report.success, JSON.stringify(report));
    assert.equal(report.contacts?.length, 3);
    assert.deepEqual(fit.value.update(pose.slice(), buffers, true), report);
  }
  assert.deepEqual(observed, [[0, 1, 2, 0, 2, 3], [0, 1, 2], [0, 1, 2, 0, 2, 3], [0, 1, 2]]);
});

test("the final worn mesh follows the original skin seam and never a separated copy", (): void => {
  // Each triangle of the square has its own chart. The diagonal is one
  // physical edge even where two table entries name the same source.
  const rest = Float64Array.from([...Array.from(skin.positions), 0, 0, 0, 1, 1, 0]);
  const wearer = {
    positions: rest, indices: [0, 1, 2, 4, 5, 3], joints: {},
    physicalVertices: {
      sources: [0, 2, 0].map((id) => ({ domain: "sheet", id })),
      vertices: [0, null, 1, null, 2, 1],
    },
  };
  const inner = pair[0]!;
  const placed = placeDressingLayers(wearer, [inner], [cut], {});
  assert.ok(placed.success);
  const chart = placed.value[0]!;
  // The final drape is shifted from its original panel placement.
  const final = Array.from(chart.surface.mesh.positions, (v, i) => i % 3 === 2 ? v + 1 / 64 : v);
  const worn = {
    ...chart,
    cut: { ...chart.cut, holds: [{ opening: "rim" }] },
    surface: { ...chart.surface, mesh: { ...chart.surface.mesh, positions: final } },
  };
  let bindings = 0;
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareCarrying(surface) {
      assert.deepEqual(Array.from(surface.indices), [0, 1, 2, 0, 2, 3]);
      const result = AutoMoviePhysicsGarment.prepareCarrying(surface);
      if (!result.success) return result;
      return { ...result, value: {
        ...result.value,
        bind(cloth) {
          ++bindings;
          assert.deepEqual(Array.from(cloth.positions), final);
          return result.value.bind(cloth);
        },
      } };
    },
  };
  const fit = bindDressingFit(wearer, [inner], [worn], undefined, undefined, undefined, solver);
  assert.ok(fit.success);
  const buffer = new Float32Array(final.length);
  assert.ok(fit.value.update(rest, [buffer]).success);
  assert.deepEqual(buffer, Float32Array.from(final));
  assert.equal(bindings, 0);
  const bent = rest.slice();
  bent[2] = bent[14] = 1 / 128;
  const shown = fit.value.update(bent, [buffer]);
  assert.ok(shown.success, JSON.stringify(shown));
  const drawing = buffer.slice();
  assert.notDeepEqual(drawing, Float32Array.from(final));
  for (const offset of [14, 17]) {
    const split = bent.slice();
    split[offset]! += 1 / 1024;
    const report = fit.value.update(split, [buffer]);
    assert.ok(!report.success && report.findings?.some((reason) => /skin.*seam/iu.test(reason)), JSON.stringify(report));
    assert.deepEqual(fit.value.update(bent, [buffer]), shown);
    assert.deepEqual(buffer, drawing);
  }
  assert.equal(bindings, 1);
});

/** Three held panels 10 mm apart, with a different thickness for each reader. */
function heldStack(solver: IAutoMovieGarmentSolver, rise = 0): IAutoMovieGarmentStretchFit {
  const stack = layers.map((layer, i) => ({
    ...layer,
    at: { x: 0, y: 0, z: 0.01 * (i + 1) + (i === 1 ? rise : 0) },
    fabric: { ...layer.fabric, thickness: 0.002 * (i + 1) },
  }));
  const placed = placeDressingLayers(skin, stack, [cut, cut, cut], {});
  assert.ok(placed.success);
  const held = placed.value.map((layer) => ({
    ...layer, cut: { ...layer.cut, holds: [{ opening: "rim" }] },
  }));
  const fit = bindDressingFit(skin, stack, held, undefined, undefined, undefined, solver);
  assert.ok(fit.success);
  return fit.value;
}

test("two outer layers share only the neutral particles beneath them", (): void => {
  const bound: IAutoMovieGarmentSolver.ICarried[] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareCarrying(surface) {
      const result = AutoMoviePhysicsGarment.prepareCarrying(surface);
      if (!result.success) return result;
      const carrier = result.value;
      return { ...result, value: {
        ...carrier,
        bind(cloth) {
          bound.push(cloth);
          return carrier.bind(cloth);
        },
      } };
    },
  };
  const rest = Float64Array.from(skin.positions);
  const moved = rest.map((v, i) => i % 3 === 0 ? v + 1 : v);
  const up = rest.slice();
  const down = rest.slice();
  up[2] = 1 / 128;
  down[2] = -1 / 128;
  for (const rise of [0, 0.002]) {
    const start = bound.length;
    const fit = heldStack(solver, rise);
    const draw = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    // Neither the published layers nor the last drawing own the neutral chart.
    for (const layer of fit.layers) layer.positions.fill(10);
    const neutral = fit.update(rest, draw, true);
    assert.ok(neutral.success, JSON.stringify(neutral));
    assert.equal(neutral.contacts!.length, 6);
    assert.ok(Math.abs(neutral.contacts![2]!.gap - (0.007 + rise)) < 1e-6);
    assert.ok(Math.abs(neutral.contacts![5]!.gap - (0.005 - rise)) < 1e-6);
    assert.ok(fit.update(moved, draw).success);
    assert.equal(bound.length, start);
    const turns = rise ? [down, up] : [up, down];
    for (const pose of [...turns, rest, turns[0]!]) {
      for (const buffer of draw) buffer.fill(-10);
      const fresh = heldStack(AutoMoviePhysicsGarment, rise);
      const expected = draw.map((row) => new Float32Array(row.length));
      const report = fresh.update(pose, expected, true);
      assert.ok(report.success, JSON.stringify(report));
      assert.deepEqual(fit.update(pose, draw, true), report);
      assert.deepEqual(draw, expected);
    }
    const stack = bound.slice(start);
    assert.deepEqual(stack.map(({ under }) => under.length), [0, 1, 2]);
    for (const cloth of stack)
      for (const [i, lower] of cloth.under.entries()) {
        assert.equal(lower.positions, stack[i]!.positions);
        assert.equal(lower.indices, stack[i]!.indices);
        assert.notEqual(lower.positions, cloth.positions);
      }
    assert.equal(stack[1]!.under[0]!.clearance, 0.003);
    assert.equal(stack[2]!.under[0]!.clearance, 0.004);
    if (start) assert.notEqual(stack[0]!.positions, bound[0]!.positions);
  }
});

test("a failed skin or layer is tried once per bending request and keeps its findings in order", (): void => {
  const refused = {
    success: false,
    value: null,
    errors: ["first broken seam", "second broken seam"].map((reason) => ({
      domain: "geometry" as const, kind: "surface" as const, severity: "error" as const,
      path: "seams", value: null, expected: "joined edges", reason, fix: "Join the edges.",
    })),
  } as const;
  let preparations = 0;
  const attempts: number[] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareCarrying(surface) {
      if (++preparations === 1) return refused;
      const result = AutoMoviePhysicsGarment.prepareCarrying(surface);
      if (!result.success) return result;
      const carrier = result.value;
      return { ...result, value: {
        ...carrier,
        bind(cloth) {
          attempts.push(cloth.under.length);
          if (attempts.length === 2) return refused;
          return carrier.bind(cloth);
        },
      } };
    },
  };
  const fit = heldStack(solver);
  const bent = Float64Array.from(skin.positions);
  bent[2] = 1 / 128;
  const draw = fit.layers.map(({ positions }) => new Float32Array(positions.length));
  const failure = { success: false, regions: [], findings: refused.errors.map(({ reason }) => reason) };
  assert.deepEqual(fit.update(bent, draw), failure);
  assert.equal(preparations, 1);
  assert.deepEqual(attempts, []);
  assert.deepEqual(fit.update(bent, draw), failure);
  assert.deepEqual(attempts, [0, 1, 2]);
  assert.ok(fit.update(skin.positions, draw).success);
  const expected = draw.map((row) => new Float32Array(row.length));
  const report = heldStack(AutoMoviePhysicsGarment).update(bent, expected, true);
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(fit.update(bent, draw, true), report);
  assert.deepEqual(draw, expected);
  assert.equal(preparations, 2);
  assert.deepEqual(attempts, [0, 1, 2, 1]);
});

test("partial bindings carry every layer and keep ordered errors and warnings on each bend", () => {
  const note = (reason: string, severity: "error" | "warning") => ({
    domain: "geometry" as const, kind: "surface" as const, severity,
    path: "thread", value: null, expected: "one direction per face", reason, fix: "Supply the missing directions.",
  });
  const bent = Float64Array.from(skin.positions);
  bent[2] = 1 / 128;
  const reference = heldStack(AutoMoviePhysicsGarment);
  const expected = reference.layers.map(({ positions }) => new Float32Array(positions.length));
  const clean = reference.update(bent, expected, true);
  assert.ok(clean.success);
  for (const partial of [true, false]) {
    let bindings = 0;
    const fit = heldStack({
      ...AutoMoviePhysicsGarment,
      prepareCarrying(surface) {
        const prepared = AutoMoviePhysicsGarment.prepareCarrying(surface);
        assert.ok(prepared.success);
        return { success: true, warnings: [note("skin", "warning")], value: {
          bind(cloth) {
            const bound = prepared.value.bind(cloth);
            assert.ok(bound.success);
            ++bindings;
            const i = cloth.under.length;
            const warnings = [note("layer " + i, "warning")];
            if (!partial || i === 1) return { ...bound, warnings };
            return {
              success: false, value: bound.value, warnings,
              errors: [note("thread " + i, "error"), note("support " + i, "error")],
            };
          },
        } };
      },
    });
    const draw = expected.map((row) => new Float32Array(row.length));
    for (const touching of [false, true]) {
      for (const row of draw) row.fill(NaN);
      const report = fit.update(bent, draw, touching);
      assert.deepEqual(draw, expected);
      assert.deepEqual(report.regions, clean.regions);
      assert.deepEqual(report.contacts, touching ? clean.contacts : undefined);
      assert.equal(report.success, !partial);
      assert.deepEqual(report.findings, partial
        ? ["thread 0", "support 0", "thread 2", "support 2"]
        : undefined);
      assert.deepEqual(report.warnings, ["skin", "layer 0", "layer 1", "layer 2"]);
    }
    assert.equal(bindings, 3);
    const rest = fit.update(skin.positions, draw);
    assert.ok(rest.success);
    assert.equal(rest.warnings, undefined);
  }
});

test("a carried panel keeps its own friction and reports an unfinished settle before retrying", (): void => {
  const layer = layers[0]!;
  const own = { ...layer.fabric, id: "smooth", friction: 0 };
  const grain = { x: -3, y: 4 };
  const pieces = placedPieces(layer, [
    [linedPanel("plain", 1 / 8, 1), 1 / 16],
    [{ ...linedPanel("smooth", 3 / 8, 1), grain, fabric: own }, 1 / 16],
    [{ ...linedPanel("plainEnd", 5 / 8, 1), grain: { x: 2, y: 0 } }, 1 / 16],
  ]);
  // The order of declarations need not be the order of the triangles.
  const pattern = { ...pieces.cut.pattern, panels: [...pieces.cut.pattern.panels].reverse() };
  const placed = { ...pieces, cut: { ...pieces.cut, pattern } };
  const seen: IAutoMovieGarmentSolver.ICarried[] = [];
  let calls: number = 0;
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareCarrying() {
      return { success: true, value: {
        bind(cloth) {
          seen.push(cloth);
          return { success: true, value(_skin, _under, _unturned, _pierced, unresolved) {
            if (++calls === 1) unresolved?.(0.002, 0.000001);
            return Float64Array.from(cloth.positions);
          } };
        },
      } };
    },
  };
  const fit = bindDressingFit(skin, [layer], [placed], undefined, undefined, undefined, solver);
  assert.ok(fit.success);
  // The bound law belongs to the fit, including when binding waits for a bend.
  own.friction = 1;
  grain.x = 3;
  const bent = Float64Array.from(skin.positions);
  bent[2] = 1 / 128;
  const buffers = [new Float32Array(27)];
  const first = fit.value.update(bent, buffers);
  const second = fit.value.update(bent, buffers);
  assert.deepEqual({
    panels: seen[0]!.panels,
    thread: seen[0]!.thread,
    attempts: calls,
    bindings: seen.length,
    findings: first.findings,
    success: [first.success, second.success],
  }, {
    panels: [{ from: 1, count: 1, fabric: { ...own, friction: 0 } }],
    thread: Float64Array.of(0, 1, 0, -0.6, 0.8, 0, 1, 0, 0),
    attempts: 2,
    bindings: 1,
    findings: [layer.id + ": settling left 0.002 m of movement above the 0.000001 m tolerance."],
    success: [false, true],
  });
});

test("a rounded wearer and a bent wearer share the same two bindings but keep independent draw checks", (): void => {
  // The second vertex is less than half a float32 step past 1. The remaining
  // corners stay put, so drawing the skin is not a rigid translation.
  const rest = Float64Array.from(skin.positions);
  rest[3] = 1 + 1 / 33_554_432;
  const rounded = Float64Array.from(Float32Array.from(rest));
  const bent = rounded.slice();
  bent[2] = 1 / 128;
  const source = { ...skin, positions: rest };
  const pair = layers.slice(0, 2).map((layer, index) => ({
    ...layer, fabric: { ...layer.fabric, friction: index / 2 },
  }));
  const placed = placeDressingLayers(source, pair, [cut, cut], {});
  assert.ok(placed.success);
  const held = placed.value.map((layer) => ({
    ...layer, cut: { ...layer.cut, holds: [{ opening: "rim" }] },
  }));
  let preparations = 0;
  const poses: number[][] = [[], []];
  const bindings: number[] = [];
  const checks: Float64Array[] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareCarrying(surface) {
      ++preparations;
      const result = AutoMoviePhysicsGarment.prepareCarrying(surface);
      if (!result.success) return result;
      const carrier = result.value;
      return { ...result, value: {
        bind(cloth) {
          assert.deepEqual(cloth.fabric, pair[cloth.under.length]!.fabric);
          const index: number = cloth.under.length;
          bindings.push(index);
          const bound = carrier.bind(cloth);
          if (!bound.success) return bound;
          return { ...bound, value(points, under, unturned, pierced, unresolved) {
            poses[index]!.push(...Array.from(points));
            return bound.value(points, under, unturned, pierced, unresolved);
          } };
        },
      } };
    },
    prepareClearance(props) {
      const result = AutoMoviePhysicsGarment.prepareClearance(props);
      if (!result.success) return result;
      return { ...result, value(points) {
        checks.push(points.slice());
        return result.value(points);
      } };
    },
  };
  const fit = bindDressingFit(source, pair, held, undefined, undefined, undefined, solver);
  assert.ok(fit.success);
  const buffers = pair.map(() => new Float32Array(9));
  function compare(points: Float64Array, evaluations: number): void {
    const fresh = bindDressingFit(source, pair, held, undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fresh.success);
    const expected = pair.map(() => new Float32Array(9));
    const report = fresh.value.update(points, expected, true);
    assert.ok(report.success, JSON.stringify(report));
    const start = checks.length;
    assert.deepEqual(fit.value.update(points, buffers, true), report);
    assert.deepEqual(buffers, expected);
    assert.equal(checks.length, start + evaluations);
    if (evaluations) assert.deepEqual(checks.slice(start), expected.map((b) => Float64Array.from(b)));
  }
  compare(rest, 2);
  assert.deepEqual([preparations, poses, bindings], [0, [[], []], []]);
  compare(rounded, 2);
  compare(rounded.slice(), 0);
  assert.deepEqual([preparations, poses, bindings], [1, [[...rounded], [...rounded]], [0, 1]]);
  compare(bent, 2);
  assert.equal(fit.value.update(rounded, buffers.slice(1)).success, false);
  compare(rest, 0);
  compare(bent, 0);
  compare(rounded, 2);
  const sequence: number[] = [...rounded, ...bent, ...rounded];
  assert.deepEqual([preparations, poses, bindings], [1, [sequence, sequence], [0, 1]]);
});

test("the same separated panels can pierce each other only after the translated draw rounds", (): void => {
  // Facing +Z, the larger triangle lies on z = (1 + x) / 8. The smaller
  // parallel triangle is entirely inside its footprint and 1/128 m higher.
  const panels = [
    [0, 0, 1 / 8, 1, 0, 1 / 4, 0, 1, 1 / 8],
    [1 / 8, 1 / 8, 19 / 128, 3 / 8, 1 / 8, 23 / 128, 1 / 8, 3 / 8, 19 / 128],
  ];
  const indices = [0, 1, 2, 3, 4, 5];
  for (const scale of [1, 2]) for (const order of [[0, 1], [1, 0]]) {
    const positions = order.flatMap((i) => panels[i]!).map((v) => scale * v);
    const name = order.join("-");
    const layer = { ...layers[0]!, id: name };
    const flat = order.flatMap((i) => {
      const side = scale * (i === 0 ? 2 : 1 / 2);
      return [{ x: 0, y: 0 }, { x: side, y: 0 }, { x: 0, y: side }];
    });
    const chart: IAutoMovieModelProducts.ILayer = {
      id: name, support: layer, origin: { x: 0, y: 0, z: 0 }, stance: [],
      cut: {
        ...cut, holds: [{ opening: "rim" }],
        topology: {
          ...cut.topology!, flat, indices, particles: indices, masses: indices.map(() => 1),
          panels: order.flatMap((i) => Array<string>(3).fill(String(i))),
        },
      },
      surface: {
        domain: name, step: 0, bounds: null, mesh: { positions, indices, normals: null, uvs: null, skin: null },
      },
    };
    const fit = bindDressingFit(skin, [layer], [chart], undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fit.success);
    const draw = new Float32Array(positions.length);
    const initial = fit.value.update(skin.positions, [draw], true);
    assert.ok(initial.success, JSON.stringify(initial));
    const saved = draw.slice();
    // At 2^19 the spacing becomes 1/16 m. Two corners round below the
    // larger panel, one above. Both incident edges cross the face interior.
    const move = (v: number, i: number) => i % 3 === 2 ? v + scale * 524_288 : v;
    const moved = Array.from(skin.positions, move);
    const original = Float64Array.from(positions, move);
    const clearance = AutoMoviePhysicsGarment.prepareClearance({
      support: { ...layer, wearer: { ...skin, positions: moved } }, under: [], indices, count: 6,
    });
    assert.ok(clearance.success);
    assert.equal(clearance.value(original), null);
    const failed = fit.value.update(moved, [draw], true);
    assert.equal(failed.success, false);
    assert.deepEqual(draw, Float32Array.from(original));
    const errors = clearance.value(Float64Array.from(draw));
    assert.ok(errors);
    assert.deepEqual(failed.findings, errors.map(({ reason }) => name + ": " + reason));
    assert.match(failed.findings!.join(), /and itself go through each other in 2 places at second 0/u);
    assert.deepEqual(fit.value.update(skin.positions, [draw], true), initial);
    assert.deepEqual(draw, saved);
    assert.deepEqual(fit.value.update(moved, [draw], true), failed);
  }
});

test("without a solver nothing is measured", (): void => {
  const placed = placeDressingLayers(skin, layers.slice(0, 1), [cut], {});
  assert.ok(placed.success);
  const fit = bindDressingFit(skin, layers.slice(0, 1), placed.value, undefined);
  assert.ok(fit.success);
  assert.equal("contacts" in fit.value.update(skin.positions, [new Float32Array(9)], true), false);
});

for (const shift of [0, 2]) {
  test(`contact demand preserves the checked layers at translation ${shift}`, (): void => {
    const pair = layers.slice(0, 2);
    const placed = placeDressingLayers(skin, pair, [cut, cut], {});
    assert.ok(placed.success);
    // A held panel needs a clearance check even when its bounds are disjoint.
    const held = placed.value.map((layer) => ({
      ...layer, cut: { ...layer.cut, holds: [{ opening: "rim" }] },
    }));
    let checks: number = 0;
    const prepared: boolean[] = [];
    const measured: boolean[] = [];
    const solver: IAutoMovieGarmentSolver = {
      ...AutoMoviePhysicsGarment,
      prepareClearance(props) {
        ++checks;
        return AutoMoviePhysicsGarment.prepareClearance(props);
      },
      prepareGap(props) {
        prepared.push(props.solid);
        const gap = AutoMoviePhysicsGarment.prepareGap(props);
        return (cloth) => {
          measured.push(props.solid);
          return gap(cloth);
        };
      },
    };
    const fit = bindDressingFit(skin, pair, held, undefined, undefined, undefined, solver);
    assert.ok(fit.success);
    const pose: number[] = Array.from(skin.positions, (v, i) => i % 3 === 0 ? v + shift : v);
    const buffers = pair.map(() => new Float32Array(9));
    const plain = fit.value.update(pose, buffers);
    assert.ok(plain.success, JSON.stringify(plain));
    assert.deepEqual([checks, prepared, measured], [2, [], []]);
    const draw = buffers.map((buffer) => buffer.slice());
    const contact = fit.value.update([...pose], buffers, true);
    const fresh = bindDressingFit(skin, pair, held, undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fresh.success);
    assert.deepEqual(contact, fresh.value.update(pose, pair.map(() => new Float32Array(9)), true));
    assert.deepEqual(contact.contacts?.map(({ inner, outer }) => [inner, outer]), [
      [null, "shirt"], [null, "jacket"], ["shirt", "jacket"],
    ]);
    const original = structuredClone(contact);
    (contact.contacts![0]!.at as { x: number }).x = 100;
    buffers[0]!.fill(100);
    const failed = fit.value.update(pose, buffers.slice(1), true);
    assert.deepEqual(failed, { success: false, findings: ["2 garments need a buffer each, and 1 were given."], regions: [] });
    const unrequested = fit.value.update(pose, buffers);
    assert.deepEqual(buffers, draw);
    assert.deepEqual(fit.value.update(pose, buffers, true), original);
    assert.deepEqual({ checks, prepared, measured, unrequested }, {
      checks: 2, prepared: [true, false], measured: [true, true, false], unrequested: plain,
    });
    const moved = pose.map((v, i) => i % 3 === 0 ? v + 1 : v);
    const after = fit.value.update(moved, buffers, true);
    assert.deepEqual(after, fresh.value.update(moved, pair.map(() => new Float32Array(9)), true));
    assert.notDeepEqual(buffers, draw);
    assert.deepEqual([checks, prepared, measured], [
      4, [true, false, true, false], [true, true, false, true, true, false],
    ]);
  });
}
