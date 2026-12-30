import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentRoof } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentBuilding, AutoMovieEnvironmentLayout } from "../index";
import { plainDoor } from "../internal/test/place-changes/plainDoor";
import { routeCart } from "../internal/test/place-changes/routeCart";

test("editing a cut after assembly keeps the frame and routes only through open doors", () => {
  const cut = (x: number) => [{ x: -x, y: 0 }, { x, y: 0 }, { x, y: 2 }, { x: -x, y: 2 }];
  const door = plainDoor();
  const building = AutoMovieEnvironmentLayout.building({
    color: "#887766", wallThickness: 0.25, slabThickness: 0.1,
    levels: [{
      id: "floor", height: 3,
      rooms: {
        hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 4 } },
        study: { type: "rectangle", value: { x: 4, z: 0, width: 4, depth: 4 } },
        annex: { type: "rectangle", value: { x: 8, z: 0, width: 4, depth: 4 } },
      },
      openings: [
        {
          id: "panel", kind: "door", between: { from: "hall", to: "study" },
          offset: 0, outline: cut(0.375),
          fill: { type: "model", model: { part: door }, aperture: "way", joints: ["swing"] },
        },
        {
          id: "arch", kind: "passage", between: { from: "study", to: "annex" },
          offset: 0, width: 1, height: 2,
        },
      ],
    }],
  });
  const level = building.levels[0]!;
  const [panel, arch] = level.openings!;
  assert.ok(panel && panel.fill.type === "model" && arch);
  const fill = panel.fill;
  const read = (owner: AutoMovieCompiler, halfWidth: number, angle: number) => {
    const content = AutoMovieEnvironmentBuilding.building({
      ...building, levels: [{ ...level, openings: [
        { ...panel, outline: cut(halfWidth), fill: { ...fill, values: { swing: angle } } },
        arch,
      ] }],
    });
    const result = owner.environment.compile(AutoMovieEnvironmentLayout.create({
      id: "lot", entries: [{ type: "place", id: "house", content }],
    }));
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments.slice(-2)]),
      halfWidth < 0.5 ? [["dependency", ["maxSize", "x"]]] : [], JSON.stringify(errors));
    assert.deepEqual(result.warnings ?? [], []);
    const environment = result.value;
    assert.ok(environment);
    const layers = owner.environment.spaceLayers(environment);
    assert.ok(layers.success);
    const openings = layers.value[0]!.openings;
    assert.deepEqual(openings.map(({ id, fill }) => [id, fill]),
      [["floor/panel", "floor/panel"], ["floor/arch", null]]);
    const xs = openings[0]!.profile!.outline.map(({ x }) => x);
    assert.equal(Math.max(...xs) - Math.min(...xs), 2 * halfWidth);
    const frames = environment.placements.filter(({ path }) => path.at(-1) === "panel");
    assert.equal(frames.length, 1);
    const bounds = frames[0]!.bounds!;
    assert.ok(nclose(bounds.max.z - bounds.min.z, 1, 1e-9));
    const graph = owner.environment.routeGraph(environment);
    assert.ok(graph.success);
    const links = graph.value.links.filter(({ connectorId }) => connectorId === "lot/house/floor/panel");
    assert.equal(links.length, angle === 0 ? 0 : 2);
    // The open leaf occupies 2 cm at the hinge side of the 90 cm aperture.
    // A centred load loses that much clearance on both sides, unless the cut is narrower.
    const width = halfWidth === 0.375 ? 0.75 : 0.86;
    for (const link of links) {
      assert.equal(link.sections.length, 1);
      const section = link.sections[0]!;
      assert.ok(section.surfaceId !== null);
      assert.ok(nclose(section.width, width, 1e-9));
      assert.equal(section.height, 2);
    }
    const trip = (from: string, to: string, halfLoad: number) =>
      owner.environment.linkRoute({
        environment, from: "lot/house/floor/" + from, to: "lot/house/floor/" + to,
        body: routeCart(halfLoad, 1),
      });
    const through = trip("hall", "study", 0.375);
    const between = trip("hall", "study", 0.40625);
    const wide = trip("hall", "study", 0.4375);
    const other = trip("study", "annex", 0.5);
    for (const route of [through, between, wide, other]) assert.deepEqual(route.warnings ?? [], []);
    assert.ok(other.success, JSON.stringify(!other.success && other.errors));
    assert.deepEqual(other.value.pieces.map(({ connectorId }) => connectorId), ["lot/house/floor/arch"]);
    if (angle === 0) {
      for (const route of [through, between, wide]) {
        assert.ok(!route.success && route.value === null);
        assert.deepEqual(route.errors.map(({ kind }) => kind), ["disconnected"]);
      }
    } else {
      assert.ok(through.success);
      assert.deepEqual(through.value.pieces.map(({ connectorId }) => connectorId), ["lot/house/floor/panel"]);
      if (halfWidth === 0.5) {
        assert.ok(between.success);
        assert.deepEqual(between.value.pieces.map(({ connectorId }) => connectorId), ["lot/house/floor/panel"]);
      }
      for (const [route, load] of [[wide, 0.875], [between, 0.8125]] as const) {
        if (load === 0.8125 && halfWidth === 0.5) continue;
        assert.ok(!route.success && route.value === null);
        assert.deepEqual(route.errors.map(({ kind }) => kind), ["width"]);
        const failure = route.errors[0]!;
        assert.ok(failure.domain === "route" && failure.measured !== null);
        assert.equal(failure.connectorId, "lot/house/floor/panel");
        assert.ok(nclose(failure.measured, width, 1e-9));
        assert.equal(failure.bound, load);
      }
    }
    return { openings, frame: frames[0]!.frame, errors, links, through, between, wide, other };
  };
  using owner = new AutoMovieCompiler();
  const open = read(owner, 0.5, 90);
  for (const [width, angle] of [
    [0.5, 0], [0.5, 90], [0.375, 90], [0.375, 0], [0.375, 90], [0.5, 90],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const edited = read(owner, width, angle);
    assert.deepEqual(edited, read(fresh, width, angle));
    assert.deepEqual(edited.other, open.other);
    assert.deepEqual(edited.frame, open.frame);
    if (width === 0.5 && angle === 90) assert.deepEqual(edited, open);
  }
});

test("keeps a shared opening on a named plan edge when two rooms identify it", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, boundary: number, reverse: boolean, missing: boolean) => {
    const wall = { from: "west", to: "east" };
    const room = (id: string, x: number, width: number) => ({
      id, outline: { type: "rectangle" as const, x, z: 0, width, depth: 6 },
    });
    const result = owner.environment.compile({
      type: "environment", id: "lot",
      entries: [{ type: "place", id: "house", content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#cccccc", roughness: 0.6 },
        levels: [{
          id: "floor", height: 3,
          rooms: [room("west", 0, boundary), room("east", boundary, 9 - boundary), room("annex", 12, 3)],
          walls: [{ ...wall, finish: { color: "#875624", material: "wood" } }],
          openings: [{
            id: "view", kind: "window", sill: 1, fill: { type: "void", width: 1, height: 1 },
            wall: missing ? { from: "west", to: "annex" } : reverse ? { from: "east", to: "west" } : wall,
            along: { offset: reverse ? -0.5 : 0.5 },
          }],
        }],
      }) }],
    });
    assert.ok(result.value);
    const place = result.value;
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ segments }) => segments.slice(-3)), missing ? [["openings", "view", "wall"]] : []);
    const faces = ["west", "east"].map((side) => {
      const space = place.spaces.find(({ path }) => path.at(-1) === side)!;
      const answer = owner.environment.roomFaces({ environment: place, spaceId: space.id });
      assert.ok(answer.success);
      const shared = answer.value.filter(({ behind }) => behind !== null);
      assert.equal(shared.length, 1);
      const face = shared[0]!;
      assert.equal(face.material, "wood");
      assert.equal(face.openings.length, missing ? 0 : 1);
      for (const p of face.outline) assert.ok(nclose(p.x, boundary + (side === "west" ? -0.1 : 0.1), 1e-9));
      return face;
    });
    const anchors = owner.environment.anchors(place);
    assert.ok(anchors.success);
    const view = anchors.value.find(({ path }) => path.join("/") === "house/floor/view")?.frame;
    if (missing) assert.equal(view, undefined);
    else {
      assert.ok(view);
      const p = view.position;
      assert.ok(nclose(Math.hypot(p.x - boundary, p.y - 1, p.z - 2.5), 0, 1e-9));
      const q = view.rotation;
      assert.ok(nclose(2 * (q.x * q.z + q.w * q.y), reverse ? -1 : 1, 1e-9));
    }
    const annex = place.placements.find(({ path }) => path.join("/") === "house/floor/annex/floor");
    assert.ok(annex);
    return { view, faces, annex, errors, warnings: result.warnings ?? [] };
  };
  const first = read(kept, 4, false, false);
  for (const [boundary, reverse, missing] of [
    [5, false, false], [5, true, false], [5, false, true], [4, false, false],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const changed = read(kept, boundary, reverse, missing);
    assert.deepEqual(changed, read(fresh, boundary, reverse, missing));
    assert.deepEqual(changed.annex, first.annex);
    if (boundary === 4) assert.deepEqual(changed, first);
  }
});

test("keeps a shared opening on a named plan edge through line and arc edits", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, bow: number, reverse: boolean, missing: boolean) => {
    const from = { x: 4, z: 0 }, to = { x: 4, z: 6 };
    const a = { x: 0, z: 0 }, b = { x: 0, z: 6 };
    const c = { x: 9, z: 0 }, d = { x: 9, z: 6 };
    const line = (start: typeof a, end: typeof a) => ({ type: "line" as const, from: start, to: end });
    const shared = bow === 0 ? line(from, to)
      : { type: "arc" as const, from, through: { x: 4 + bow, z: 3 }, to };
    const wall = { from: "west", to: "east", edge: "partition" };
    const result = owner.environment.compile({
      type: "environment", id: "lot",
      entries: [{ type: "place", id: "house", content: AutoMovieEnvironmentLayout.building({
        wallThickness: 0.2, slabThickness: 0.1, color: "#cccccc", finish: { roughness: 0.6 },
        levels: [{
          id: "floor", height: 3,
          edges: {
            partition: shared, south: line(a, from), north: line(to, b), west: line(b, a),
            front: line(from, c), east: line(c, d), back: line(d, to),
          },
          rooms: {
            west: { type: "edges", value: { edges: [
              { edge: "south" }, { edge: "partition" }, { edge: "north" }, { edge: "west" },
            ] } },
            east: { type: "edges", value: { edges: [
              { edge: "front" }, { edge: "east" }, { edge: "back" }, { edge: "partition", reverse: true },
            ] } },
            annex: { type: "rectangle", value: { x: 12, z: 0, width: 3, depth: 6 } },
          },
          walls: [{ ...wall, finish: { color: "#875624", material: "wood" } }],
          openings: [{
            id: "view", kind: "window", sill: 1, width: 1, height: 1, offset: 0,
            between: reverse ? { from: "east", to: "west" } : { from: "west", to: "east" },
            edge: missing ? "absent" : "partition",
          }],
        }],
      }) }],
    });
    assert.ok(result.value, JSON.stringify(!result.success && result.errors));
    const place = result.value;
    const errors = result.success ? [] : result.errors;
    assert.equal(errors.length, missing ? 1 : 0, JSON.stringify(errors));
    if (missing) assert.ok(errors[0]!.segments.includes("view"));
    const faces = ["west", "east"].map((side) => {
      const space = place.spaces.find(({ path }) => path.at(-1) === side)!;
      const answer = owner.environment.roomFaces({ environment: place, spaceId: space.id });
      assert.ok(answer.success);
      const shared = answer.value.filter(({ behind }) => behind !== null);
      assert.ok(shared.length && shared.every(({ material }) => material === "wood"));
      assert.equal(shared.some(({ openings }) => openings.length > 0), !missing);
      return shared;
    });
    const anchors = owner.environment.anchors(place);
    assert.ok(anchors.success);
    const view = anchors.value.find(({ path }) => path.join("/") === "house/floor/view")?.frame;
    if (missing) assert.equal(view, undefined);
    else {
      assert.ok(view);
      const p = view.position;
      // The one-metre aperture sets the scale for the projected arc.
      assert.ok(nclose(Math.hypot(p.x - 4 - bow, p.y - 1, p.z - 3), 0, 0.005), JSON.stringify(p));
      const q = view.rotation;
      const forwardX = 2 * (q.x * q.z + q.w * q.y);
      assert.ok((reverse ? -forwardX : forwardX) >= 0.9999619230641713);
    }
    const annex = place.placements.find(({ path }) => path.join("/") === "house/floor/annex/floor");
    assert.ok(annex);
    return { view, faces, annex, errors, warnings: result.warnings ?? [] };
  };
  const first = read(kept, 0, false, false);
  for (const [bow, reverse, missing] of [
    [1, false, false], [0.5, true, false], [0.5, false, true], [0, false, false],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const edit = read(kept, bow, reverse, missing);
    assert.deepEqual(edit, read(fresh, bow, reverse, missing));
    assert.deepEqual(edit.annex, first.annex);
    if (!bow) assert.deepEqual(edit, first);
  }
});

test("keeps partial storeys and named slab openings independent", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, open: boolean) => {
    const result = owner.environment.compile({
      type: "environment", id: "wing",
      entries: [{ type: "place", id: "house", content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96" },
        levels: ["hall", "gallery", "deck"].map((id) => ({
          id, height: 3, rooms: [{ id: "bay", outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 } }],
        })),
      }) }],
      openings: open ? [{
        id: "hatch", kind: "hatch", hostId: "house/gallery/bay/floor",
        from: ["house", "hall", "bay"], to: ["house", "gallery", "bay"],
        fill: { type: "void", width: 1, height: 1 },
      }] : [],
    });
    assert.ok(result.value);
    const floor = (level: string) => {
      const space = result.value!.spaces.find(({ path }) => path.join("/") === "house/" + level + "/bay");
      assert.ok(space);
      const faces = owner.environment.roomFaces({ environment: result.value!, spaceId: space.id });
      assert.ok(faces.success);
      return faces.value.find(({ kind }) => kind === "floor")!;
    };
    const support = (level: string, x: number) => {
      const spaceId = result.value!.spaces.find(({ path }) => path.join("/") === "house/" + level + "/bay")!.id;
      const ground = owner.environment.ground({ environment: result.value!, spaceId, x, z: 0.5 });
      assert.ok(ground.success);
      return ground.value?.height;
    };
    return { gallery: floor("gallery"), deck: floor("deck"),
      middle: support("gallery", 0), side: support("gallery", 1.5), above: support("deck", 0),
      errors: result.success ? [] : result.errors, warnings: result.warnings ?? [] };
  };
  const closed = read(kept, false);
  assert.deepEqual(closed.errors, []);
  const opened = read(kept, true);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(opened, read(fresh, true));
  assert.deepEqual(opened.deck, closed.deck);
  assert.deepEqual(read(kept, false), closed);
  assert.deepEqual(opened.errors, []);
  assert.equal(opened.gallery.openings.length, closed.gallery.openings.length + 1);
  assert.ok(closed.middle !== undefined && closed.above !== undefined);
  assert.equal(opened.middle, undefined);
  assert.equal(opened.side, closed.middle);
  assert.equal(opened.above, closed.above);
});

test("keeps partial storeys independent across disjoint wings", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, x: number, elevation: number) => {
    const wing = (id: string, left: number, floor: number, height: number) => ({
      id, elevation: floor, height, rooms: [{
        id: "bay", outline: { type: "rectangle" as const, x: left, z: 0, width: 4, depth: 4 },
      }],
    });
    const result = owner.environment.compile({
      type: "environment", id: "yard", entries: [{
        type: "place", id: "house", content: AutoMovieEnvironmentBuilding.building({
          wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96" },
          levels: [wing("hall", 0, 0, 5), wing("gallery", x, elevation, 2), wing("deck", 6, 9, 2)],
        }),
      }],
    });
    assert.ok(result.value);
    const placements = result.value.placements;
    const deck = placements.filter(({ path }) => path[1] === "deck").map(({ path, frame, bounds }) => ({ path, frame, bounds }));
    assert.ok(deck.length);
    const gallery = placements.find(({ path }) => path.join("/") === "house/gallery/bay/floor");
    assert.ok(gallery?.bounds && nclose(gallery.bounds.max.y, elevation, 1e-9));
    return { deck, errors: result.success ? [] : result.errors, warnings: result.warnings ?? [] };
  };
  const original = read(kept, 6, 1.5);
  assert.deepEqual(original.errors, []);
  for (const [x, height, overlaps] of [
    [0, 5.2, false], [0, 4.9, true], [4.2, 1.5, false], [4.15, 1.5, true], [6, 1.5, false],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const result = read(kept, x, height);
    assert.deepEqual(result, read(fresh, x, height));
    assert.deepEqual(result.deck, original.deck);
    if (overlaps) assert.ok(result.errors.some(({ segments, reason }) =>
      segments.includes("gallery") && /overlap/i.test(reason)));
    else assert.deepEqual(result.errors, []);
    if (x === 6) assert.deepEqual(result, original);
  }
});

test("keeps partial storeys inside an empty hall clear of its enclosing solids", () => {
  using owner = new AutoMovieCompiler();
  const level = (id: string, origin: number, size: number, elevation: number, height: number) => ({
    id, elevation, height, rooms: [{
      id: "bay", outline: { type: "rectangle" as const, x: origin, z: origin, width: size, depth: size },
    }],
  });
  const result = owner.environment.compile({
    type: "environment", id: "lot", entries: [{
      type: "place", id: "house", content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96" },
        levels: [level("hall", 0, 8, 0, 5), level("gallery", 2, 2, 1.5, 2)],
      }),
    }],
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  for (const [id, height] of [["hall", 0], ["gallery", 1.5]] as const) {
    const floor = result.value.placements.find(({ path }) => path[1] === id && path.at(-1) === "floor");
    assert.ok(floor?.bounds && nclose(floor.bounds.max.y, height, 1e-9));
  }
});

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
