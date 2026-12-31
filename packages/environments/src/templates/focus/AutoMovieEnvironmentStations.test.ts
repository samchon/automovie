import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentAnchor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentBuilding, AutoMovieEnvironmentSpace, AutoMovieEnvironmentSpine, AutoMovieEnvironmentStations } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("replaces one supplied item inside a keyed relation around a focus", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, keys: readonly [string, ...string[]], height?: number) => {
    const space = AutoMovieEnvironmentStations.around({
      id: "suite", room: { type: "size", width: 8, depth: 8 },
      focus: { id: "desk", model: plainBox([2, 0.8, 2]), relation: { type: "at", at: { x: 0, z: 0 } } },
      stations: {
        id: "chair", model: plainBox([0.3, 0.4, 0.3]),
        relation: { keys, gap: 1, byKey: height === undefined ? undefined : { b: { part: plainBox([0.3, height, 0.3]) } } },
      },
      sites: { use: { x: 0, y: 0.4, z: 0 }, approach: { x: 0, y: 0, z: -0.7 }, leave: { x: 0.5, y: 0, z: -0.7 } },
    });
    const result = owner.environment.compile({ id: "floor", type: "environment", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const anchors = owner.environment.anchors(result.value);
    assert.ok(anchors.success);
    const seats = result.value.placements.filter(({ path }) => path[1] === "chair");
    assert.deepEqual(seats.map(({ path }) => path[2]), keys);
    return {
      members: seats.map(({ path, bounds, frame }) => {
        const key = path[2]!;
        const size = key === "b" && height !== undefined ? height : 0.4;
        assert.ok(bounds && nclose(bounds.max.y - bounds.min.y, size, 1e-9), JSON.stringify({ key, bounds, size }));
        const sites = ["approach", "use", "leave"].map((site) =>
          anchors.value.find(({ path }) => path.length === 2 && path[0] === key && path[1] === site)!.frame);
        assert.ok(nclose(sites[1]!.position.y - frame.position.y, 0.4, 1e-9));
        return { path, frame, sites };
      }),
      warnings: result.warnings ?? [],
    };
  };
  const first = read(kept, ["a", "b", "c"]);
  for (const [keys, height] of [
    [["a", "b", "c"], 0.8], [["b", "c", "a"], 0.8], [["a", "c"], undefined], [["a", "b", "c"], undefined],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const edit = read(kept, keys, height);
    assert.deepEqual(edit, read(fresh, keys, height));
    if (keys.length === 3 && keys[0] === "a") {
      assert.deepEqual(edit.members[0], first.members[0]);
      assert.deepEqual(edit.members[2], first.members[2]);
      if (height === undefined) assert.deepEqual(edit, first);
      else for (const [i, site] of edit.members[1]!.sites.entries()) {
        const before = first.members[1]!.sites[i]!;
        assert.ok(nclose(site.position.y - before.position.y, 0.2, 1e-9));
        assert.equal(site.position.x, before.position.x);
        assert.equal(site.position.z, before.position.z);
        assert.deepEqual(site.rotation, before.rotation);
      }
    }
  }
});

test("binds stations inside a supplied building", () => {
  using session = new AutoMovieCompiler();
  const suite = (width: number, keys: readonly [string, ...string[]], missing = false) => {
    const building = AutoMovieEnvironmentBuilding.building({
      wallThickness: 0.2, slabThickness: 0.1,
      finish: { color: "#85846a", roughness: 0.6 },
      levels: [{
        id: "ground", height: 3,
        rooms: [{ id: "work", outline: { type: "rectangle", x: 0, z: 0, width, depth: 8 } }],
      }],
    });
    return AutoMovieEnvironmentStations.around({
      id: "suite",
      host: { type: "environment", id: "office", entries: [{ type: "place", id: "house", content: building }] },
      room: { type: "room", room: [missing ? "absent" : "house", "ground", "work"] },
      focus: { id: "desk", model: plainBox([1, 0.8, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
      stations: { id: "seat", model: plainBox([0.4, 0.4, 0.4]), relation: { keys, gap: 0.8 } },
      sites: { approach: { x: 0, y: 0, z: -0.6 }, use: { x: 0, y: 0.4, z: 0 } },
    });
  };
  const fixed = suite(8, ["a", "b"]);
  const read = (compiler: AutoMovieCompiler, width: number, keys: readonly [string, ...string[]], missing = false) => {
    const result = compiler.environment.compile({
      type: "environment", id: "offices", entries: [],
      space: {
        type: "space", id: "pair", places: [], children: [
          { name: "left", space: suite(width, keys, missing), frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } },
          { name: "right", space: fixed, frame: { xyz: [24, 0, 8], xyzw: [0, 1, 0, 0] } },
        ],
      },
    });
    assert.ok(result.value, JSON.stringify(!result.success && result.errors));
    const sites = compiler.environment.anchors(result.value);
    assert.ok(sites.success, JSON.stringify(!sites.success && sites.errors));
    const anchors = sites.value;
    const position = (...path: string[]) => anchors.find((site) =>
      site.path.length === path.length && site.path.every((name, i) => name === path[i]),
    )?.frame.position;
    assert.equal(position("right", "suite", "desk")!.x, 20);
    const right = position("right", "a", "use");
    assert.ok(right && position("right", "b", "approach"));
    if (!missing) {
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const desk = position("left", "suite", "desk")!;
      assert.ok(nclose(desk.x, width / 2, 0.0005));
      assert.ok(nclose(desk.z, 4, 0.0005));
      assert.equal(position("left", "b", "use") !== undefined, keys.includes("b"));
      const seat = position("left", "suite", "seat", "a")!;
      const use = position("left", "a", "use")!;
      assert.ok(nclose(use.y - seat.y, 0.4, 0.0005));
    } else {
      assert.equal(result.success, false);
      assert.ok(result.errors.some(({ segments }) => segments.includes("room")));
    }
    return { right, sites: anchors, errors: result.success ? [] : result.errors, warnings: result.warnings ?? [] };
  };
  const original = read(session, 8, ["a", "b"]);
  for (const [width, keys, missing] of [[10, ["a"], false], [10, ["a"], true], [8, ["a", "b"], false]] as const) {
    using fresh = new AutoMovieCompiler();
    const changed = read(session, width, keys, missing);
    assert.deepEqual(changed.right, original.right);
    assert.deepEqual(changed, read(fresh, width, keys, missing));
    if (width === 8) assert.deepEqual(changed, original);
  }
});

test("binds stations inside a supplied building across turns and focus replacements", () => {
  using kept = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, width: number, turned: boolean) => {
    const building = AutoMovieEnvironmentBuilding.building({
      wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#85846a" },
      levels: [{
        id: "floor", height: 3,
        rooms: ["work", "exit"].map((id, index) => ({
          id, outline: { type: "rectangle", x: index * 8, z: 0, width: 8, depth: 8 },
        })),
        openings: [{
          id: "gate", kind: "passage", wall: { from: "work", to: "exit" },
          fill: { type: "void", width: 1.2, height: 2 },
        }],
      }],
    });
    const suite = AutoMovieEnvironmentStations.around({
      id: "suite", room: { type: "room", room: ["house", "floor", "work"] },
      host: { id: "office", type: "environment", entries: [{ id: "house", type: "place", content: building }] },
      focus: { id: "table", model: plainBox([width, 0.8, width]), relation: { type: "at", at: { x: 0, z: 0 } } },
      stations: { id: "seat", model: plainBox([0.2, 0.4, 0.2]), relation: { keys: ["a", "b"], gap: 0.6 } },
      sites: {
        approach: { x: 0, y: 0, z: -0.6 }, use: { x: 0, y: 0.4, z: 0 }, leave: { x: 0.5, y: 0, z: -0.6 },
        clearArea: { width: 0.4, height: 1.8, depth: 0.4, offset: { x: 0, y: 0.9, z: -0.6 } },
      },
    });
    const api = owner.environment;
    const result = api.compile({
      id: "site", type: "environment", entries: [], space: {
        type: "space", id: "host", places: [], children: [{
          name: "group", space: suite,
          frame: turned ? { xyz: [16, 0, 8], xyzw: [0, 1, 0, 0] } : { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        }],
      },
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const lookup = api.anchors(result.value);
    assert.ok(lookup.success);
    const point = (path: string) => lookup.value.find((a) => a.path.join("/") === "group/" + path)!.frame.position;
    const route = api.routeGraph(result.value);
    assert.ok(route.success);
    return {
      table: point("suite/table"), seat: point("suite/seat/a"), use: point("a/use"),
      approach: point("a/approach"), leave: point("a/leave"), gate: point("house/floor/gate"),
      edges: route.value.links.map(({ from, to, length }) => ({ from, to, length })),
      warnings: result.warnings ?? [],
    };
  };
  const original = read(kept, 1, false);
  assert.equal(original.edges.length, 2);
  for (const [width, turned] of [[2, false], [2, true], [1, false]] as const) {
    using fresh = new AutoMovieCompiler();
    const answer = read(kept, width, turned);
    assert.deepEqual(answer, read(fresh, width, turned));
    assert.deepEqual(answer.edges.map(({ from, to }) => [from, to]), original.edges.map(({ from, to }) => [from, to]));
    for (const edge of answer.edges) assert.ok(nclose(edge.length, 0.2, 1e-9));
    const { gate } = answer;
    assert.ok(nclose(Math.hypot(gate.x - 8, gate.y, gate.z - 4), 0, 1e-9));
    if (!turned) assert.deepEqual(gate, original.gate);
    assert.ok(nclose(answer.table.x, turned ? 12 : 4, 1e-9));
    const { seat, table, use, approach, leave } = answer;
    const dx = table.x - seat.x;
    const dz = table.z - seat.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    // The first seat is on a corner of the offset outline. Its approach
    // follows the direction to the centre, which changes with the table size.
    const sign = turned ? -1 : 1;
    assert.ok(nclose(Math.abs(dx * sign - (original.table.x - original.seat.x)), (width - 1) / 2, 1e-9));
    assert.ok(nclose(Math.abs(dz * sign - (original.table.z - original.seat.z)), (width - 1) / 2, 1e-9));
    const gapX = Math.max(0, Math.abs(dx) - width / 2);
    const gapZ = Math.max(0, Math.abs(dz) - width / 2);
    assert.ok(nclose(Math.sqrt(gapX * gapX + gapZ * gapZ), 0.6, 1e-9));
    assert.ok(nclose(use.y - seat.y, 0.4, 1e-9));
    assert.ok(nclose(use.x, seat.x, 1e-9) && nclose(use.z, seat.z, 1e-9));
    assert.ok(nclose(approach.x - seat.x, -0.6 * dx / distance, 1e-9));
    assert.ok(nclose(approach.z - seat.z, -0.6 * dz / distance, 1e-9));
    assert.ok(nclose(leave.x - approach.x, 0.5 * dz / distance, 1e-9));
    assert.ok(nclose(leave.z - approach.z, -0.5 * dx / distance, 1e-9));
    if (width === 1) assert.deepEqual(answer, original);
  }
});

for (const layout of [false, true]) {
  test("keeps literal and nested station paths distinct " + (layout ? "with a layout" : "without a layout"), () => {
    using session = new AutoMovieCompiler();
    const at = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
    const item = (name: string, x: number) => ({
      name, frame: at(x), use: { part: plainBox([0.2, 0.2, 0.2]) },
    });
    const read = (owner: AutoMovieCompiler, turned: boolean, missing: string | null, focus: boolean, child: boolean) => {
      const targets = [
        ["literal", ["rack/box"], 4], ["nested", ["rack", "box"], 10], ["escaped", ["rack%2Fbox"], 12],
      ] as const;
      const stations = turned ? [...targets].reverse() : targets;
      const room = AutoMovieEnvironmentSpace.compose({
        id: "room",
        places: [item("center", 7), ...stations.flatMap(([id, path, x]) =>
          id === missing || id === "nested" ? [] : [item(path[0], x)])],
        children: [{
          name: "rack", frame: at(9),
          space: AutoMovieEnvironmentSpace.compose({ id: "stock", places: missing === "nested" ? [] : [item("box", 1)] }),
        }],
        ...(layout && { layout: { type: "environment", id: "floor", entries: [] } }),
        stations: stations.map(([id, path]) => ({
          id, anchor: focus ? ["center"] : path, focus: focus ? path : ["center"],
          use: { x: 0, y: 0.4, z: 0 },
        })),
      });
      const result = owner.environment.compile({
        type: "environment", id: "site", entries: [],
        ...(!child && turned && { frame: {
          position: { x: 14, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
        } }),
        space: !child ? room : AutoMovieEnvironmentSpace.compose({
          id: "parent", places: [], children: [{
            name: "group", space: room,
            frame: turned ? { xyz: [14, 0, 0], xyzw: [0, 1, 0, 0] } : at(0),
          }],
        }),
      });
      assert.ok(result.value, JSON.stringify(!result.success && result.errors));
      const anchors = owner.environment.anchors(result.value);
      assert.ok(anchors.success);
      const sites = anchors.value.filter(({ path }) =>
        path.length === (child ? 3 : 2) && (!child || path[0] === "group") && path.at(-1) === "use");
      const errors = result.success ? [] : result.errors;
      assert.deepEqual(errors.map(({ segments }) => segments.slice(-3)),
        missing ? [["stations", missing, focus ? "focus" : "anchor"]] : []);
      for (const [id, , x] of targets) {
        const site = sites.find(({ path }) => path.at(-2) === id);
        if (id === missing) {
          if (!focus) assert.equal(site, undefined);
          continue;
        }
        assert.ok(site);
        const { position, rotation: q } = site.frame;
        const expectedX = focus ? 7 : turned ? 14 - x : x;
        assert.ok(nclose(Math.hypot(position.x - expectedX, position.y - 0.4, position.z), 0, 1e-9),
          JSON.stringify({ layout, turned, focus, id, position, expectedX }));
        const direction = (x < 7 ? 1 : -1) * (focus ? -1 : 1) * (turned ? -1 : 1);
        assert.ok(nclose(2 * (q.x * q.z + q.w * q.y), direction, 1e-9));
      }
      return { sites, errors, warnings: result.warnings ?? [] };
    };
    for (const child of [true, false]) for (const focus of [false, true]) {
      const first = read(session, false, null, focus, child);
      for (const [turned, missing] of [
        [true, null], [true, "literal"], [true, "nested"], [true, "escaped"], [false, null],
      ] as const) {
        using fresh = new AutoMovieCompiler();
        const changed = read(session, turned, missing, focus, child);
        assert.deepEqual(changed, read(fresh, turned, missing, focus, child));
        if (!turned) assert.deepEqual(changed, first);
      }
    }
  });
}

test("binds stations to the focus in each repeated cell", () => {
  using compiler = new AutoMovieCompiler();
  const sites = {
    approach: { x: 0, y: 0, z: -0.7 },
    use: { x: 0, y: 0.4, z: 0 },
    leave: { x: 0.5, y: 0, z: -0.7 },
    clearArea: { width: 0.5, depth: 0.5, height: 1.8, offset: { x: 0, y: 0.9, z: -0.7 } },
  };
  const cell = AutoMovieEnvironmentStations.around({
    id: "lounge", room: { type: "size", width: 6, depth: 6 }, sites,
    focus: { id: "table", model: plainBox([1, 0.7, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: plainBox([0.4, 0.4, 0.4]), relation: { keys: ["a", "b"], gap: 0.6 } },
  });
  assert.deepEqual(cell.stations, ["a", "b"].map((id) => ({
    ...sites, id, anchor: ["lounge", "seat", id], focus: ["lounge", "table"],
  })));
  const result = compiler.environment.compile({
    type: "environment", id: "train", entries: [],
    space: AutoMovieEnvironmentSpine.compose({
      id: "line", cells: { name: "car", keys: ["first", "last"], space: cell },
      spacing: 7, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 12 }] },
    }),
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const paths = result.value.placements.map(({ path }) => path.join("/")).sort();
  assert.deepEqual(paths, ["first", "last"].flatMap((car) =>
    ["seat/a", "seat/b", "table"].map((item) => "car/" + car + "/lounge/" + item),
  ));
  const anchor = (path: IAutoMovieEnvironmentAnchor["path"]) => {
    const site = compiler.environment.anchor({ environment: result.value, path });
    assert.ok(site.success, JSON.stringify(!site.success && site.errors));
    return site.value.frame.position;
  };
  for (const [car, z] of [["first", 0], ["last", 7]] as const) {
    const table = anchor(["car", car, "lounge", "table"]);
    assert.ok(nclose(table.z, z, 0.0005));
    for (const key of ["a", "b"]) {
      const seat = anchor(["car", car, "lounge", "seat", key]);
      const use = anchor(["car", car, key, "use"]);
      const approach = anchor(["car", car, key, "approach"]);
      const leave = anchor(["car", car, key, "leave"]);
      assert.ok(nclose(use.x, seat.x, 0.0005) && nclose(use.z, seat.z, 0.0005));
      assert.ok(nclose(use.y - seat.y, 0.4, 0.0005));
      // Approach from behind the seat and leave half a metre to its right.
      const dx = table.x - seat.x;
      const dz = table.z - seat.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      assert.ok(nclose(approach.x - seat.x, -0.7 * dx / distance, 0.0005));
      assert.ok(nclose(approach.z - seat.z, -0.7 * dz / distance, 0.0005));
      assert.ok(nclose(leave.x - approach.x, 0.5 * dz / distance, 0.0005));
      assert.ok(nclose(leave.z - approach.z, -0.5 * dx / distance, 0.0005));
    }
  }
});

test("reports a missing layout anchor and retains the other station", () => {
  using compiler = new AutoMovieCompiler();
  const cell = AutoMovieEnvironmentStations.around({
    id: "suite", room: { type: "size", width: 8, depth: 8 },
    focus: { id: "desk", model: plainBox([1.2, 0.8, 0.6]), relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "chair", model: plainBox([0.4, 0.4, 0.4]), relation: { keys: ["a", "b"], gap: 1 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
  const office = { type: "environment", id: "office", entries: [], space: cell } as const;
  const result = compiler.environment.compile({
    ...office,
    space: {
      ...cell,
      stations: [
        { ...cell.stations![0]!, anchor: ["suite", "chair", "absent"] },
        cell.stations![1]!,
      ],
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.errors.length, 1, JSON.stringify(result.errors));
  assert.match(result.errors[0]!.reason, /suite\/chair\/absent/);
  assert.deepEqual(result.errors[0]!.segments.slice(-3), ["stations", "a", "anchor"]);
  assert.ok(result.value);
  assert.equal(result.value.placements.length, 3);

  using fresh = new AutoMovieCompiler();
  const sound = fresh.environment.compile(office);
  assert.ok(sound.success, JSON.stringify(!sound.success && sound.errors));
  assert.deepEqual(result.warnings ?? [], sound.warnings ?? []);
  assert.deepEqual(
    result.value.placements.map(({ path, frame }) => ({ path, frame })),
    sound.value.placements.map(({ path, frame }) => ({ path, frame })),
  );
  const repaired = compiler.environment.compile(office);
  assert.ok(repaired.success, JSON.stringify(!repaired.success && repaired.errors));
  const restored = compiler.environment.anchors(repaired.value);
  const all = fresh.environment.anchors(sound.value);
  assert.ok(restored.success && all.success);
  assert.deepEqual(restored.value, all.value);
  assert.ok(all.value.some(({ path }) => path.join("/") === "a/use"));

  const kept = compiler.environment.anchors(result.value);
  assert.ok(kept.success);
  assert.ok(kept.value.some(({ path }) => path.join("/") === "b/use"));
  assert.deepEqual(kept.value, all.value.filter(({ path }) => path[0] !== "a"));
});
