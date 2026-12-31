import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentTerrain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentBuilding, AutoMovieEnvironmentGround, AutoMovieEnvironmentSite, AutoMovieEnvironmentSpace } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { plantedParcel } from "../../internal/test/place-changes/plantedParcel";

test("retains a seeded planting across ground edits", () => {
  using kept = new AutoMovieCompiler();
  for (const [count, noise] of [[8, false], [16, false], [8, true]] as const) {
    const parcel = plantedParcel(count);
    const terrain = noise ? {
      ...parcel,
      relief: { type: "noise" as const, amplitude: 0.3, wavelength: 12, octaves: 1, roughness: 0.5 },
    } : parcel;
    const read = (compiler: AutoMovieCompiler, seed: number, direct = false) => {
      const space = direct
        ? AutoMovieEnvironmentSite.terrain({ id: "yard", layoutId: "yard", terrainId: "ground", seed, terrain })
        : AutoMovieEnvironmentGround.compose({ id: "yard", terrain, paths: [], landmarks: [], seed });
      const result = compiler.environment.compile({ type: "environment", id: "park", entries: [], space });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const sets = compiler.environment.instances(result.value);
      assert.ok(sets.success);
      const grove = sets.value.find(({ path }) => path.includes("grove"));
      assert.ok(grove);
      assert.equal(grove.transforms.length, count);
      const ground = result.value.spaces.find(({ path }) => path.includes("ground"));
      assert.ok(ground);
      const sample = compiler.environment.ground({ environment: result.value, spaceId: ground.id, x: 7, z: 9 });
      assert.ok(sample.success && sample.value);
      return { path: grove.path, transforms: grove.transforms, height: sample.value.height, warnings: result.warnings ?? [] };
    };
    const first = read(kept, 5);
    const changed = read(kept, 19);
    assert.deepEqual(changed.path, first.path);
    if (noise) assert.notEqual(changed.height, first.height);
    else assert.equal(changed.height, first.height);
    assert.notDeepEqual(changed.transforms.map((t) => t.translation), first.transforms.map((t) => t.translation));
    for (const seed of [19, 5]) {
      using fresh = new AutoMovieCompiler();
      const expected = read(fresh, seed, true);
      assert.deepEqual(read(kept, seed), expected);
      assert.deepEqual(seed === 5 ? first : changed, expected);
    }
  }
});

test("retains a seeded planting across ground edits with leaning stems and a local hole", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, seed: number, hole?: { x: number; z: number }) => {
    const source = plantedParcel(8);
    const terrain = {
      ...source,
      plantings: [{
        id: "grove", area: source.plantings![0]!.area,
        species: [{ id: "stem", model: { part: plainBox([1, 2, 1], { mount: "base" }) }, trunk: 1 }],
        lean: { toward: 90, most: 60 },
      }],
      holes: hole && [{ id: "well", outline: {
        type: "rectangle" as const, x: hole.x - 0.2, z: hole.z - 0.2, width: 0.4, depth: 0.4,
      } }],
    };
    const space = AutoMovieEnvironmentGround.compose({ id: "yard", terrain, paths: [], landmarks: [], seed });
    const made = owner.environment.compile({ type: "environment", id: "park", entries: [], space });
    assert.ok(made.success, JSON.stringify(!made.success && made.errors));
    const sets = owner.environment.instances(made.value);
    assert.ok(sets.success);
    const stems = sets.value.find(({ path }) => path.includes("grove"))!.transforms;
    assert.ok(stems.length >= 2);
    // The stem's intersection with the ground is an ellipse. Its longer
    // radius is half the diameter divided by the local up axis's vertical component.
    const circles = stems.map(({ translation, rotation }) => ({
      ...translation, radius: 0.5 / (1 - 2 * (rotation.x * rotation.x + rotation.z * rotation.z)),
    }));
    for (const [i, a] of circles.entries()) {
      for (const b of circles.slice(0, i)) {
        const x = a.x - b.x, z = a.z - b.z, span = a.radius + b.radius;
        assert.ok(x * x + z * z >= span * span, JSON.stringify({ a, b }));
      }
    }
    return { stems, warnings: made.warnings ?? [] };
  };
  const first = read(kept, 5);
  const removed = first.stems[0]!;
  const cut = read(kept, 5, removed.translation);
  assert.ok(!cut.stems.some(({ id }) => id === removed.id));
  const distant = first.stems.filter(({ translation }) =>
    Math.abs(translation.x - removed.translation.x) > 2 || Math.abs(translation.z - removed.translation.z) > 2);
  assert.ok(distant.length);
  for (const stem of distant) assert.deepEqual(cut.stems.find(({ id }) => id === stem.id), stem);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, 5, removed.translation), cut);
  assert.deepEqual(read(kept, 5), first);
});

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
  const groundIds = ground.map(({ id }) => id).sort();
  assert.ok(groundIds.length >= 2);
  assert.deepEqual(
    draw.value.map(({ placement }) => placement).filter((id) => groundIds.includes(id)).sort(),
    groundIds,
  );
});
