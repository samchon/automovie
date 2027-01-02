import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompiledEnvironment, IAutoMovieEnvironmentTerrain } from "@automovie/interface";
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
    const grove = sets.value.find(({ path }) => path.includes("grove"))!;
    const stems = grove.transforms;
    assert.ok(stems.length >= 2);
    const planted = made.value.placements.filter(({ path }) => path.includes("plantings"));
    assert.deepEqual(planted.map(({ path, iterations }) => ({ path, iterations })),
      stems.map(({ id }) => ({ path: [...grove.path, id], iterations: [] })));
    assert.equal(new Set(planted.map(({ id }) => id)).size, stems.length);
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
  const original = structuredClone(first);
  const removed = first.stems[0]!;
  const cut = read(kept, 5, removed.translation);
  assert.deepEqual(first, original);
  assert.ok(!cut.stems.some(({ id }) => id === removed.id));
  assert.ok(cut.stems.some(({ id }, index) => id !== String(index)));
  const distant = first.stems.filter(({ translation }) =>
    Math.abs(translation.x - removed.translation.x) > 2 || Math.abs(translation.z - removed.translation.z) > 2);
  assert.ok(distant.length);
  for (const stem of distant) assert.deepEqual(cut.stems.find(({ id }) => id === stem.id), stem);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, 5, removed.translation), cut);
  assert.deepEqual(read(kept, 5), first);
});

test("planting addresses keep the enclosing repeat history without a planting ordinal", () => {
  using owner = new AutoMovieCompiler();
  const yard = AutoMovieEnvironmentGround.compose({
    id: "yard", seed: 5, terrain: plantedParcel(8), paths: [], landmarks: [],
  });
  const read = (session: AutoMovieCompiler, keys: readonly string[], hole?: { x: number; z: number }) => {
    const cut = hole && AutoMovieEnvironmentGround.compose({
      id: "yard", seed: 5, paths: [], landmarks: [],
      terrain: {
        ...plantedParcel(8),
        holes: [{ id: "well", outline: {
          type: "rectangle", x: hole.x - 0.2, z: hole.z - 0.2, width: 0.4, depth: 0.4,
        } }],
      },
    });
    const space = AutoMovieEnvironmentSpace.compose({
      id: "row", places: [], children: [{
        name: "plot", space: yard,
        repeat: {
          keys, relation: { type: "chain", step: { xyz: [24, 0, 0], xyzw: [0, 0, 0, 1] } },
          ...(cut && { byKey: { right: { space: cut } } }),
        },
      }],
    });
    const result = session.environment.compile({ type: "environment", id: "park", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const sets = session.environment.instances(result.value);
    assert.ok(sets.success);
    const groves = sets.value.filter(({ path }) => path.includes("grove"));
    assert.equal(groves.length, keys.length);
    const plants = result.value.placements.filter(({ path }) => path.includes("plantings"));
    assert.equal(plants.length, keys.length * 8);
    assert.equal(new Set(plants.map(({ id }) => id)).size, plants.length);
    for (const [index, key] of keys.entries()) {
      const grove = groves.find(({ path }) => path[1] === key)!;
      assert.deepEqual(grove.path, ["plot", key, "ground", "plantings", "grove"]);
      assert.equal(grove.transforms.length, 8);
      assert.deepEqual(plants.filter(({ path }) => path[1] === key).map(({ id }) => id),
        grove.transforms.map(({ id }) => [...grove.path, id].join("/")));
      assert.deepEqual(plants.filter(({ path }) => path[1] === key).map(({ path, iterations }) => [path, iterations]),
        grove.transforms.map(({ id }) => [[...grove.path, id], [index]]));
    }
    return plants.map(({ id, path, iterations, frame }) => ({ id, path, iterations, frame }));
  };
  const first = read(owner, ["left", "right"]);
  const left = first.filter(({ path }) => path[1] === "left");
  const right = first.filter(({ path }) => path[1] === "right");
  const { x, z } = right[0]!.frame.position;
  const hole = { x: x - 24, z };
  const cut = read(owner, ["left", "right"], hole);
  const survivors = cut.filter(({ path }) => path[1] === "right");
  assert.deepEqual(cut.filter(({ path }) => path[1] === "left"), left);
  assert.ok(!survivors.some(({ id }) => id === right[0]!.id));
  // One metre separates candidates. The 40 cm cut removes only the first
  // stem, so the next seven move one slot without acquiring new addresses.
  assert.deepEqual(survivors.slice(0, 7), right.slice(1));
  assert.ok(!right.some(({ id }) => id === survivors[7]!.id));
  using freshCut = new AutoMovieCompiler();
  assert.deepEqual(read(freshCut, ["left", "right"], hole), cut);
  assert.deepEqual(read(owner, ["left", "right"]), first);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(owner, ["right", "left"]), read(fresh, ["right", "left"]));
  assert.deepEqual(read(owner, ["left", "right"]), first);
});

test("pairs each literal landmark with its own attachment from one point read", () => {
  for (const names of [["a/b", "a"], ["a", "a/b", "b", "a#contact"]]) {
    const reads: string[] = [];
    const points = names.map((id, i) => ({ id, at: { x: 2 * i + 1, z: 3 } }));
    const space = AutoMovieEnvironmentGround.compose({
      id: "court", paths: [],
      terrain: {
        width: 12, depth: 12, relief: { type: "plane" }, tolerance: 0.05,
        finish: { color: "#978760", roughness: 0.6 },
      },
      landmarks: points.map((point) => ({
        get point() {
          reads.push(point.id);
          return point;
        },
        content: { type: "object", model: { part: plainBox([1, 1, 1]) } },
      })),
    });
    assert.deepEqual(reads, names);
    const [ground, ...attached] = space.layout!.entries;
    assert.ok(ground?.type === "place" && ground.content.type === "terrain");
    assert.deepEqual(ground.content.amenities, points);
    assert.deepEqual(attached.map((entry) => {
      assert.ok(entry.type === "place");
      return [entry.id, entry.place];
    }), names.map((id) => [id, { on: ["ground", "amenities", id] }]));
  }
});

test("a graded sibling pad survives edits, reordering and undo", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, height: number, reverse: boolean) => {
    const pad = (id: string, x: number, height: number) => ({
      id, grade: { margin: 0.5, cut: 1, fill: 1 }, height: { type: "local", height },
      area: { type: "outline", outline: { type: "rectangle", x, z: 2, width: 2, depth: 2 } },
    }) as const;
    const pads = [pad("fixed", 2, 1), pad("edit", 10, height)];
    const space = AutoMovieEnvironmentGround.compose({
      id: "yard", paths: [], landmarks: [],
      terrain: {
        width: 16, depth: 8, tolerance: 0.01, relief: { type: "plane" },
        finish: { color: "#978760", roughness: 0.6 }, pads: reverse ? pads.reverse() : pads,
      },
    });
    const result = owner.environment.compile({ type: "environment", id: "park", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const spaceId = result.value.spaces.find(({ path }) => path.includes("ground"))!.id;
    return [3, 7, 11].map((x) => {
      const sample = owner.environment.ground({ environment: result.value, spaceId, x, z: 3 });
      assert.ok(sample.success && sample.value);
      return sample.value.height;
    });
  };
  for (const [height, reverse] of [[0.5, false], [1, true], [1, false], [0.5, false]] as const) {
    using fresh = new AutoMovieCompiler();
    const samples = read(kept, height, reverse);
    assert.deepEqual(samples, [1, 0, height]);
    assert.deepEqual(read(fresh, height, reverse), samples);
  }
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
  const pieces = result.value.placements.filter(({ release }) => release);
  assert.equal(pieces.length, 1);
  const piece = pieces[0]!;
  assert.equal(piece.path[0], "quay");
  assert.equal(piece.release!.massKg, 800);
  const room = result.value.spaces.find(({ path }) => path.includes("hall"))!;
  const inspect = (environment: IAutoMovieCompiledEnvironment) => {
    const drawings = compiler.environment.display(environment);
    const world = compiler.environment.collisionWorld(environment);
    const faces = compiler.environment.roomFaces({ environment, spaceId: room.id });
    assert.ok(drawings.success && world.success && faces.success);
    return {
      draws: drawings.value.map(({ placement }) => placement),
      solids: world.value.anchored.filter(({ entryId }) => entryId === piece.id).map(({ id }) => id),
      cuts: faces.value.flatMap(({ openings }) => openings.filter(({ id }) => id === piece.id)),
    };
  };
  const before = inspect(result.value);
  assert.equal(before.draws.filter((id) => id === piece.id).length, 1);
  assert.ok(before.solids.length > 0);
  assert.deepEqual(before.cuts, []);
  const read = compiler.environment.preparePose!(result.value, []);
  const released = [piece.id];
  const open = read({ released });
  assert.ok(open.success);
  released[0] = "missing";
  const after = inspect(open.value);
  assert.deepEqual(after.draws, before.draws.filter((id) => id !== piece.id));
  assert.deepEqual(after.solids, []);
  assert.equal(after.cuts.length, 1);
  const partial = read({ released: ["missing", piece.id, "also-missing"] });
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.errors.map(({ segments }) => segments), [["released", 0], ["released", 2]]);
  assert.deepEqual(inspect(partial.value), after);
  const restored = compiler.environment.pose({ environment: open.value, released: [] });
  assert.ok(restored.success);
  assert.deepEqual(inspect(restored.value), before);
  assert.deepEqual(inspect(open.value), after);
  assert.deepEqual(inspect(result.value), before);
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
