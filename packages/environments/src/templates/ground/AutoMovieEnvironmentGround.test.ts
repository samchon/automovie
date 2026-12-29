import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentTerrain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentBuilding, AutoMovieEnvironmentGround, AutoMovieEnvironmentSpace } from "../../index";

test("keeps air with the region whose ceiling supplies its cover", () => {
  using compiler = new AutoMovieCompiler();
  const finish = { color: "#978760", roughness: 0.6 };
  for (const covered of [true, false]) {
    const air = {
      covered, portalReach: 0,
      medium: covered ? { scattering: 0.08, absorption: 0.02, anisotropy: 0 } : null,
    };
    const space = AutoMovieEnvironmentGround.compose({
      id: "court", paths: [],
      terrain: { width: 12, depth: 12, relief: { type: "plane" }, tolerance: 0.05, finish },
      landmarks: [{
        point: { id: "porch", at: { x: 2, z: 3 } },
        content: {
          type: "enclosed", air,
          extrude: {
            outline: { type: "rectangle", x: 0, z: 0, width: 3, depth: 4 },
            height: 3, openTop: !covered, floor: finish, wall: finish,
          },
        },
      }],
    });
    const porch = space.layout!.entries[1]!;
    assert.ok(porch.type === "place" && porch.content.type === "enclosed");
    assert.deepEqual(porch.content.air, air);
    const result = compiler.environment.compile({ type: "environment", id: "yard", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const room = result.value.spaces.find(({ path }) => path[0] === "porch");
    assert.ok(room);
    const faces = compiler.environment.roomFaces({ environment: result.value, spaceId: room.id });
    assert.ok(faces.success);
    assert.equal(faces.value.filter(({ kind }) => kind === "ceiling").length, covered ? 1 : 0);
    const floor = faces.value.find(({ kind }) => kind === "floor")!;
    assert.equal(Math.min(...floor.outline.map(({ x }) => x)), 2);
    assert.equal(Math.min(...floor.outline.map(({ z }) => z)), 3);
  }
});

test("keeps a water and the adjoining parcels with their own landmarks", () => {
  using compiler = new AutoMovieCompiler();
  const finish = { color: "#978760", roughness: 0.6 };
  const shore: IAutoMovieEnvironmentTerrain.IBorder = {
    edge: "maxX", neighbor: ["pier", "ground"], neighborEdge: "minX", heightRule: "self",
  };
  const panel = {
    id: "shutter", densityKgPerM3: 2000,
    outline: [{ x: 1, y: 0.5 }, { x: 3, y: 0.5 }, { x: 3, y: 1.5 }, { x: 1, y: 1.5 }],
  };
  const house = AutoMovieEnvironmentBuilding.building({
    wallThickness: 0.2, slabThickness: 0.1, finish,
    levels: [{
      id: "floor", height: 3,
      rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }],
      walls: [{
        from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
        releases: [panel],
      }],
    }],
  });
  assert.deepEqual(house.levels[0]!.walls![0]!.releases, [panel]);
  const parcel = (height: number) => ({
    width: 12, depth: 12, relief: { type: "plane" as const, height }, tolerance: 0.05, finish,
  });
  const quay = AutoMovieEnvironmentGround.compose({
    id: "quay", paths: [],
    terrain: {
      ...parcel(1), borders: [shore],
      water: [{
        id: "basin", height: 1, depth: 2, grade: { cut: 1, fill: 1 }, finish,
        outline: { type: "rectangle", x: 7, z: 7, width: 3, depth: 3 },
        flow: { x: 0, y: 0, z: 0.25 },
      }],
    },
    landmarks: [{ point: { id: "house", at: { x: 1, z: 1 } }, content: house }],
  });
  const pier = AutoMovieEnvironmentGround.compose({
    id: "pier", paths: [], terrain: parcel(1), landmarks: [],
  });
  const space = AutoMovieEnvironmentSpace.compose({
    id: "port", places: [],
    children: [
      { name: "quay", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, space: quay },
      { name: "pier", frame: { xyz: [12, 0, 0], xyzw: [0, 0, 0, 1] }, space: pier },
    ],
  });
  const result = compiler.environment.compile({ type: "environment", id: "port", entries: [], space });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const anchor = compiler.environment.anchor({
    environment: result.value, path: ["quay", "house", "floor", "hall"],
  });
  assert.ok(anchor.success, JSON.stringify(!anchor.success && anchor.errors));
  assert.deepEqual(anchor.value.frame.position, { x: 3, y: 1, z: 3 });
  const ground = result.value.placements.filter(({ path }) => path[1] === "ground");
  assert.deepEqual(ground.map(({ frame }) => frame.position.x), [0, 12]);
  const draw = compiler.environment.display(result.value);
  assert.ok(draw.success);
  assert.ok(draw.value.some(({ placement }) => placement.includes("ground")));
});
