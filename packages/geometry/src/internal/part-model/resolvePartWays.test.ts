import type { IAutoMoviePartPlacement, IAutoMoviePartSpace, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { environmentLayout } from "../environment-runtime/environmentLayout";
import { pathValue } from "../path-tree/pathValue";
import { saloonSpace } from "../test/part-model/saloonSpace";

const { resolvePartSpace } = AutoMovieGeometryModel;

function ride(rest = 2, length = 8): IAutoMoviePartSpace {
  const { use } = saloonSpace("car").places[0]!;
  return {
    type: "space", id: "ride",
    places: [
      { name: "car", use, along: { way: "rail", rest } },
      { name: "deck/a", use, frame: { xyz: [1, 0, 2], xyzw: [0, 0, 0, 1] } },
    ],
    ways: [{
      id: "rail",
      way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: length }] },
      stops: [{ id: "a", place: "deck/a", at: 2 }],
      sections: [{
        id: "left", segments: 1,
        finish: { material: "steel", color: "#808080", roughness: 0.5 },
        outlines: [[{ x: -1, y: 0 }, { x: -0.5, y: 0 }, { x: -0.5, y: -0.25 }, { x: -1, y: -0.25 }]],
      }],
    }],
  };
}

describe("resolvePartWays", () => {
  it("retains one local rail assembly across nested placements, replacements and undo", () => {
    for (const count of [8, 16, 8]) {
      const space = ride();
      const route = space.ways![0]!;
      let reads = 0;
      const sections = route.sections;
      let coordinates = 0;
      const firstSection = sections![0]!;
      assert.ok(firstSection.outlines);
      for (const point of firstSection.outlines[0]!)
        for (const key of ["x", "y"] as const) {
          const value = point[key];
          Object.defineProperty(point, key, { get: () => { ++coordinates; return value; } });
        }
      Object.defineProperty(route, "sections", { get: () => { ++reads; return sections; } });
      const result = resolvePartSpace({
        space: { type: "space", id: "park", places: [],
          children: Array.from({ length: count }, (_, i) => ({
            name: "ride/" + i, space, frame: { xyz: [i, 0, 4], xyzw: [0, 1, 0, 0] },
          })) },
        replacedPaths: [["ride/0", "car"]],
      });
      assert.ok(result.success);
      assert.equal(reads, 1);
      assert.equal(coordinates, 8);
      assert.equal(result.value.occurrences.length, count * 2);
      assert.equal(result.value.staticParts.length, count * 3 - 1);
      assert.equal(result.value.ways?.length, count);
      const original = result.value.ways![0]!.sections[0]!;
      for (const way of result.value.ways!) assert.equal(way.sections[0], original);
      const geometry = original.scene.parts[0]!.geometry;
      assert.ok(geometry.type === "mesh");
      const { positions } = geometry.mesh;
      let visits = 0;
      Object.defineProperty(geometry.mesh, "positions", { value: new Proxy(positions, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      }) });
      const state = environmentLayout({
        source: { type: "environment", id: "park", entries: [] },
        models: { next: new Map() }, scope: [], ways: result.value.ways,
      }, () => "key", (fault) => { throw fault; });
      const track = pathValue(state.tracks, ["ride/1", "rail"]);
      assert.ok(track);
      assert.equal(track.length, 8);
      assert.deepEqual(track.rest, { car: 2 });
      assert.deepEqual(track.stops, { a: 2 });
      assert.deepEqual(track.frame.position, { x: 1, y: 0, z: 4 });
      assert.equal(state.collisions.length, count);
      assert.deepEqual(state.layout.placements[1]!.path, ["ride/1", "rail", "left"]);
      const bounds = state.layout.placements[1]!.bounds;
      assert.ok(bounds);
      assert.equal(bounds.min.x, 1.5);
      assert.equal(bounds.max.z, 4);
      // One scan of a local mesh suffices. Placing its measured box needs no vertex reads.
      assert.equal(visits, positions.length);
    }
  });

  it("keeps usable rails and cars when an outline has no area", () => {
    const space = ride();
    const route = space.ways![0]!;
    const good = route.sections![0]!;
    const bad = {
      id: "thin",
      segments: good.segments,
      finish: good.finish,
      outlines: [[{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }]],
    };
    const result = resolvePartSpace({ space: { ...space, ways: [{ ...route, sections: [bad, good] }] } });
    assert.ok(!result.success && result.value);
    assert.equal(result.value.occurrences.length, 2);
    assert.equal(result.value.ways![0]!.sections.length, 1);
    assert.deepEqual(result.errors.map((e) => e.segments), [["ways", 0, "sections", 0, "outlines", 0]]);
  });

  it("locates disagreements, unknown routes and invalid stops without losing unrelated placements", () => {
    const space = ride(2);
    const route = space.ways![0]!;
    const carUse = space.places[0]!.use;
    const conflicting = {
      name: "car",
      use: carUse,
      frame: { xyz: [0, 0, 2], xyzw: [0, 0, 0, 1] },
      along: { way: "rail", rest: 3 },
    } as unknown as IAutoMoviePartSpace["places"][number];
    const result = resolvePartSpace({ space: { ...space,
      places: [conflicting, space.places[1]!, { name: "other", use: carUse, along: { way: "missing", rest: 1 } }],
      ways: [{ ...route, stops: [...route.stops!,
        { id: "a", place: "deck/a", at: 4 }, { id: "b", place: "gone", at: 4 },
        { id: "c", place: "deck/a", at: 10 }] }],
    } });
    assert.ok(!result.success && result.value);
    assert.equal(result.value.occurrences.length, 2);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["reference", "places", 2, "along", "way"],
      ["conflict", "places", 0, "along", "rest"],
      ["duplicate", "ways", 0, "stops", 1, "id"],
      ["reference", "ways", 0, "stops", 2, "place"],
      ["range", "ways", 0, "stops", 3, "at"],
    ]);
    const flat = resolvePartSpace({ space: ride(0, 0) });
    assert.ok(!flat.success);
    assert.deepEqual(flat.errors[0]!.segments, ["ways", 0, "way"]);
  });

  it("places a waiting deck at the boarding edge after track, gap and car edits", () => {
    const frame = (x: number, y: number, z: number) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] } as const);
    const car = (x: number): IAutoMoviePartPlacement => ({
      name: "car", along: { way: "rail", site: "bogie", rest: 1 },
      use: { part: {
        type: "leaf",
        element: { shape: { type: "box", width: 2, height: 1, depth: 2 }, material: "steel",
          weight: { type: "measured", kg: 50 } },
        ports: {},
        sites: {
          bogie: { frame: frame(0, -0.5, 0.25), surface: { type: "point" } },
          door: { frame: frame(x, 0.5, 0.25), surface: { type: "point" } },
        },
      } },
    });
    const platform = (depth: number): IAutoMoviePartUse => ({ part: {
      type: "leaf",
      element: { shape: { type: "box", width: 3, height: 0.2, depth }, material: "wood",
        weight: { type: "measured", kg: 12 } },
      ports: { edge: { frame: frame(0, 0.1, -depth / 2), accepts: "base" } },
    } });
    const seat = { way: "rail", stop: "near", car: "car", boarding: "door",
      edge: "edge", side: "+x", gap: 0.1 } as const;
    const deck: IAutoMoviePartPlacement = { name: "deck", use: platform(2), atStop: seat };
    const fixed: IAutoMoviePartPlacement = { name: "fixed", use: deck.use, frame: frame(9, 0, 0) };
    const first = car(1);
    const initial: IAutoMoviePartSpace = {
      type: "space", id: "ride", places: [deck, first, fixed],
      ways: [{ id: "rail", way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] },
        stops: [{ id: "near", at: 4, place: "deck" }, { id: "far", at: 8, place: "fixed" }] }],
    };
    const cold = resolvePartSpace({ space: initial });
    assert.ok(cold.success, cold.success ? "" : JSON.stringify(cold.errors));
    const check = (space: IAutoMoviePartSpace, x: number, z: number): void => {
      const options = { space, replacedPaths: [["car"]] };
      const edited = resolvePartSpace({ ...options, previous: cold.value });
      assert.deepEqual(edited, resolvePartSpace(options));
      assert.ok(edited.success);
      const [waiting, moving, other] = edited.value.occurrences;
      const p = waiting!.worldFrame.translation;
      assert.ok(Math.abs(p.x - x) < 1e-12 && Math.abs(p.z - z) < 1e-12 && Math.abs(p.y - 0.9) < 1e-12,
        JSON.stringify(p));
      assert.equal(moving!.activeStatic, false);
      assert.equal(waiting!.activeStatic, true);
      assert.equal(edited.value.staticParts.length, 2);
      assert.deepEqual(other!.worldFrame.translation, { x: 9, y: 0, z: 0 });
      assert.deepEqual(edited.value.ways![0]!.track.rest, { car: 1 });
      assert.deepEqual(edited.value.ways![0]!.track.stops, { near: 4, far: 8 });
      assert.deepEqual(resolvePartSpace({ space: initial, previous: edited.value }), cold);
    };
    check(initial, 2.1, 4);
    check({ ...initial, ways: [{ ...initial.ways![0]!,
      way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }] } }] }, 4, -2.1);
    check({ ...initial, places: [{ ...deck, atStop: { ...seat, gap: 0.3 } }, first, fixed] }, 2.3, 4);
    check({ ...initial, places: [deck, car(0.75), fixed] }, 1.85, 4);
    check({ ...initial, places: [{ ...deck, use: platform(4) }, first, fixed] }, 3.1, 4);
    const broken = resolvePartSpace({ space: { ...initial,
      places: [{ ...deck, atStop: { ...seat, stop: "lost" } }, first, fixed] }, previous: cold.value });
    assert.ok(!broken.success && broken.value);
    assert.deepEqual(broken.errors.map(({ segments }) => segments), [
      ["places", 0, "atStop", "stop"], ["ways", 0, "stops", 0, "place"],
    ]);
    assert.deepEqual(broken.value.occurrences.map(({ path }) => path), [["car"], ["fixed"]]);
    assert.deepEqual(broken.value.ways![0]!.track.stops, { far: 8 });
    const nested = resolvePartSpace({ space: {
      type: "space", id: "park", places: [], children: [{
        name: "ride/1", scale: 2, frame: { xyz: [10, 1, 1], xyzw: [0, 1, 0, 0] }, space: initial,
      }],
    } });
    assert.ok(nested.success);
    const point = nested.value.occurrences[0]!.worldFrame.translation;
    assert.ok(Math.abs(point.x - 5.8) < 1e-12 && Math.abs(point.y - 2.8) < 1e-12 && Math.abs(point.z + 7) < 1e-12);
    assert.deepEqual(nested.value.ways![0]!.track.stops, { near: 8, far: 16 });
  });

  it("stands a car on a way by its running site without an explicit frame (#8815)", () => {
    const carUse: IAutoMoviePartSpace["places"][number]["use"] = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 1.6, height: 1.2, depth: 2.4 },
          material: "steel",
          color: "#556677",
          weight: { type: "measured", kg: 400 },
        },
        ports: {
          base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        },
        sites: {
          running: {
            frame: { xyz: [0, -0.6, 0.25], xyzw: [0, 0, 0, 1] },
            surface: { type: "point" },
          },
        },
      },
    };
    const { use: deckUse } = saloonSpace("deck").places[0]!;
    const waySpace: IAutoMoviePartSpace = {
      type: "space",
      id: "site-ride",
      places: [
        {
          name: "car",
          use: carUse,
          along: { way: "rail", rest: 3.5, site: "running" },
        },
        { name: "deck/a", use: deckUse, frame: { xyz: [1, 0, 3.5], xyzw: [0, 0, 0, 1] } },
      ],
      ways: [{
        id: "rail",
        way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] },
        stops: [{ id: "a", place: "deck/a", at: 3.5 }],
      }],
    };
    const result = resolvePartSpace({ space: waySpace });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const car = result.value.occurrences.find((occ) => occ.path.join("/") === "car");
    assert.ok(car);
    // Running site at [0, -0.6, 0.25] stands on course.car(3.5) = [0, 0, 3.5],
    // so the car origin rests at [0, +0.6, 3.25].
    assert.ok(Math.abs(car.worldFrame.translation.x - 0) < 1e-9);
    assert.ok(Math.abs(car.worldFrame.translation.y - 0.6) < 1e-9);
    assert.ok(Math.abs(car.worldFrame.translation.z - 3.25) < 1e-9);
    assert.deepEqual(result.value.ways![0]!.track.rest, { car: 3.5 });

    // Missing site on an along-only car reports a reference finding at places/0/along/site.
    const missingSite = resolvePartSpace({
      space: {
        ...waySpace,
        places: [
          {
            name: "car",
            use: carUse,
            along: { way: "rail", rest: 3.5, site: "bogie" },
          },
          waySpace.places[1]!,
        ],
      },
    });
    assert.ok(!missingSite.success);
    assert.deepEqual(
      missingSite.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["reference", "places", 0, "along", "site"]],
    );
  });
});
