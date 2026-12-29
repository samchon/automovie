import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentRoof } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentBuilding } from "../index";

test("declares roofs and open storeys over two convex wings of an L", () => {
  using compiler = new AutoMovieCompiler();
  const wing = (id: string, z: number, width: number) => ({
    id, thickness: 0.15, slopes: { "-z": 0.5, "+z": 0.5 },
    outline: { type: "rectangle" as const, x: 0, z, width, depth: 4 },
  });
  const roofs = [wing("long", 0, 8), wing("short", 4, 4)];
  const result = compiler.environment.compile({
    type: "environment", id: "yard",
    entries: [{
      id: "house", type: "place",
      content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96" },
        levels: [{
          id: "floor", height: 3, open: true,
          rooms: roofs.map(({ id, outline }) => ({ id, outline })),
        }],
        roofs,
      }),
    }],
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const names = new Set(result.value.placements.filter(({ path }) => path[1] === "roofs").map(({ path }) => path[2]));
  assert.deepEqual(names, new Set(["long", "short"]));
});

test("keeps a stepped parapet opposite the missing wall of an open set", () => {
  using compiler = new AutoMovieCompiler();
  const wall = (z: number) => ({ from: "set", to: null, edge: { from: { x: 0, z }, to: { x: 6, z } } });
  const result = compiler.environment.compile({
    type: "environment", id: "lot",
    entries: [{
      id: "stage", type: "place",
      content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96" },
        levels: [{
          id: "floor", height: 3, open: true,
          rooms: [{ id: "set", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }],
          walls: [{
            ...wall(4),
            outline: [
              { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 3 }, { x: 4, y: 3 },
              { x: 4, y: 4 }, { x: 2, y: 4 }, { x: 2, y: 3 }, { x: 0, y: 3 },
            ],
          }],
          openings: [{
            id: "open", kind: "passage", wall: wall(0), fill: { type: "void", width: 6, height: 3 },
          }],
        }],
      }),
    }],
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const layers = compiler.environment.spaceLayers(result.value);
  assert.ok(layers.success);
  const layer = layers.value[0]!;
  assert.equal(layer.elements.filter(({ kind }) => kind === "wall").length, 3);
  const faces = compiler.environment.roomFaces({ environment: result.value, spaceId: layer.id + "/floor/set" });
  assert.ok(faces.success);
  const high = faces.value.flatMap(({ outline }) => outline.filter(({ y }) => y === 4));
  assert.deepEqual(high.map(({ x }) => x).sort(), [2, 4]);
});

test("declares roofs and open storeys and keeps the house after a bad roof", () => {
  using compiler = new AutoMovieCompiler();
  const outline = { type: "rectangle", x: 0, z: 0, width: 8, depth: 6 } as const;
  const roof = {
    id: "ridge", thickness: 0.2, outline,
    slopes: { "-x": 0.7002075382097097, "+x": 0.7002075382097097 },
  };
  const build = (roofs: readonly IAutoMovieEnvironmentRoof[], open: boolean) =>
    compiler.environment.compile({
      type: "environment", id: "house",
      entries: [{
        type: "place", id: "hall",
        content: AutoMovieEnvironmentBuilding.building({
          wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96", roughness: 0.5 },
          levels: [{ id: "floor", rooms: [{ id: "nave", outline }], height: 2.9, open }],
          roofs,
        }),
      }],
    });
  const gable = build([roof], false);
  assert.ok(gable.success, JSON.stringify(!gable.success && gable.errors));
  const slopes = gable.value.placements.filter(({ path }) => path[1] === "roofs");
  const high = Math.max(...slopes.map(({ bounds }) => bounds!.max.y));
  assert.ok(nclose(high - 3 - roof.thickness, 2.8008, 0.0001));
  const open = build([], true);
  assert.ok(open.success);
  assert.equal(open.value.placements.some(({ path }) => path[1] === "roofs"), false);
  assert.ok(open.value.placements.length < build([], false).value!.placements.length);
  const bad = build([{ ...roof, slopes: { unknown: 1 } }], false);
  assert.equal(bad.success, false);
  assert.ok(bad.errors.some(({ path }) => path.includes("ridge")));
  assert.ok(bad.value?.placements.some(({ path }) => path[1] === "floor"));
  const restored = build([roof], false);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.placements, gable.value.placements);
});
