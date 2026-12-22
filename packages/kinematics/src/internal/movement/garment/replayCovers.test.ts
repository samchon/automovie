import type { IAutoMovieGarmentFabric, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../../performance/preparePerformanceReader";
import type { IReplayInput } from "../../playback/IReplayInput";
import { bindMaterial } from "../../playback/bindMaterial";
import { integrateReplay } from "../../playback/integrateReplay";
import { layGarment } from "../../playback/layGarment";
import { playBranch } from "./playBranch";
import { replayBranch } from "./replayBranch";
import { replayCovers } from "./replayCovers";

const [SIDE, CELLS, STEPS, DT]: [number, number, number, number] = [0.02, 2, 12, 0.01];
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};

/** A level square of cloth at a height, whose particles are held at a height of their own at each step or fall freely. */
function sheet(id: string, height: number, held?: (step: number) => number): IReplayInput {
  const flat: { x: number; y: number }[] = [];
  const indices: number[] = [];
  const rest: number[] = [];
  for (let i: number = 0; i <= CELLS; ++i)
    for (let j: number = 0; j <= CELLS; ++j) {
      flat.push({ x: SIDE * i / CELLS, y: SIDE * j / CELLS });
      rest.push(SIDE * i / CELLS, height, SIDE * j / CELLS);
      if (i === CELLS || j === CELLS) continue;
      const a: number = (CELLS + 1) * i + j;
      const b: number = a + CELLS + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const masses: number[] = flat.map(() => 0);
  for (const corner of indices) masses[corner]! += fabric.density * (SIDE / CELLS) ** 2 / 6;
  const topology: IAutoMovieGarmentTopology = {
    flat, indices, masses, panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [],
  };
  const boundaries = Array.from({ length: STEPS + 1 }, (_, step) => ({
    step, capsules: [], anchors: held ? flat.map((_point, particle) => ({
      particle, position: { x: rest[3 * particle]!, y: held(step), z: rest[3 * particle + 2]! },
    })) : [],
  }));
  return {
    boundaries,
    domain: {
      type: "indexed-cloth", version: 1, id, units: "meter", rest, mass: masses, indices, rims: {}, states: [],
      colliders: [], wind: null, selfCollision: true, anchors: [],
      solver: { fixedStepDuration: DT, gravity: { x: 0, y: held ? 0 : -9.80665, z: 0 }, drag: 0, iterations: 1,
        referenceSpeed: 1, maxSteps: STEPS, stretchCompliance: 0 },
    },
    worn: { wearer: "person", topology, pattern: { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric,
      stretch: 0.1, clearance: 0.002, solids: [], approach: [[]], frames: boundaries.map(() => []) },
  };
}

test("every garment over a worked one follows it, and the others keep their staged cloth", () => {
  const solve = (input: IReplayInput, below: Parameters<typeof replayBranch>[0]["below"] = []) => {
    const history = integrateReplay(input, below);
    assert.ok(history.success, JSON.stringify(history));
    const layer = layGarment(input, history.value);
    assert.ok(layer);
    return layer;
  };
  const shirt: IReplayInput = sheet("shirt", 0, () => 0);
  const vest: IReplayInput = sheet("vest", 0.003);
  const coat: IReplayInput = sheet("coat", 0.006);
  const apart: IReplayInput = sheet("scarf", 0.003);
  const staged = solve(shirt);
  const over = solve(vest, [staged]);
  const materials = new Map([
    ["shirt", { input: shirt, below: [] }], ["scarf", { input: apart, below: [] }],
    ["vest", { input: vest, below: [staged] }], ["coat", { input: coat, below: [over, staged] }],
  ]);
  const stagedSurfaces = new Map([...materials].map(([id, { input, below }]) => {
    const history = integrateReplay(input, below);
    assert.ok(history.success);
    return [id, bindMaterial(input, history.value, "person").surface(STEPS * DT)];
  }));
  // The movement lifts the shirt by half a millimetre in each step.
  const keys = shirt.boundaries.map(({ step }) => ({ step, time: step * DT }));
  const worked = replayBranch(materials.get("shirt")!, sheet("shirt", 0, (step) => 0.0005 * step).boundaries, keys);
  assert.ok(worked.success, JSON.stringify(worked));

  const still = { x: 0, y: 0, z: 0 };
  const frame = { position: still, rotation: { ...still, w: 1 } };
  const base = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: STEPS * DT }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, shapes: [], groupContacts: [], inHand: [], flights: [], performers: [],
    effects: [...stagedSurfaces].map(([subject, surface]) => ({ type: "cloth" as const, subject, surface })),
  } }), undefined, { materials, sites: new Map(), declarations: [...materials].map(([id, { input }]) => {
    assert.ok(input.domain.type === "indexed-cloth");
    return { id, frame, points: {}, soft: { type: "clothFollow" as const, wearer: "person", cloth: input.domain } };
  }) });
  const played = playBranch(base, "shirt", worked.value);
  assert.ok(played.success, JSON.stringify(played));
  const reader = played.value;
  const end = { filmSecond: STEPS * DT };
  const heights = ["shirt", "vest", "coat"].map((id) => {
    const shown = reader.soft(id, end);
    assert.ok(shown.success);
    return shown.value.filter((_, i) => i % 3 === 1);
  });
  for (const [i, row] of heights.entries())
    if (i) for (const [k, y] of row.entries())
      assert.ok(y - heights[i - 1]![k]! > fabric.thickness, `${i}: ${y}`);
  // The staged vest rested on the shirt as it lay before.
  assert.ok(Math.max(...over.history.frames.at(-1)!.filter((_, i) => i % 3 === 1)) < Math.min(...heights[1]!));

  // Every read of the performance shows the garments where they lie now, each once.
  const drawn = reader.read(end);
  assert.ok(drawn.success);
  const surfaces = new Map(drawn.value.effects.flatMap((row) => row.type === "cloth" ? [[row.subject, row.surface] as const] : []));
  assert.equal(drawn.value.effects.length, materials.size);
  for (const [i, id] of ["shirt", "vest", "coat"].entries()) {
    const { positions } = surfaces.get(id)!.mesh;
    assert.deepEqual(positions.filter((_, k) => k % 3 === 1), heights[i]);
    const history = reader.garment({ subject: id, item: id, cut: "sheet", material: "sheet" });
    assert.ok(history.success);
    assert.deepEqual(history.value.sample(end.filmSecond)?.surface, surfaces.get(id));
  }
  assert.equal(surfaces.get("scarf"), stagedSurfaces.get("scarf"));

  // A cover rests on what the keys show, even where that is not what the solver gave.
  const lifted = worked.value.keys.map((key) => ({ ...key, positions: key.positions.map((v, i) => i % 3 === 1 ? v + 0.0005 : v) }));
  const covers = replayCovers(materials, "shirt", { ...worked.value, keys: lifted });
  assert.ok(covers.success, JSON.stringify(covers));
  assert.deepEqual([...covers.value.keys()], ["vest", "coat"]);
  const rested = covers.value.get("vest")!.keys.at(-1)!.positions;
  assert.ok(lifted.at(-1)!.positions.every((y, k) => k % 3 !== 1 || rested[k]! - y > fabric.thickness));
});
