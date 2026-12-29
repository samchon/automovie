import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentFocus,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSpace,
  AutoMovieEnvironmentSpine,
} from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

const room = { type: "size", width: 8, depth: 6 } as const;
const center = { type: "at", at: { x: 0, z: 0 } } as const;
const quarter = { xyz: [0, 0, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } as const;

function stand(compiler: AutoMovieCompiler, content: IAutoMovieEnvironmentFurnishing) {
  return compiler.environment.compile({
    type: "environment", id: "interior", entries: [{ type: "place", id: "room", content }],
  });
}

test("kitchen run takes its pitch from the supplied cabinet", () => {
  using compiler = new AutoMovieCompiler();
  const run = (width: number) => stand(compiler, AutoMovieEnvironmentRoom.furnishedRoom({
    room, rows: [{
      id: "unit", wall: "-z", keys: ["sink", "prep", "hob"], gap: 0.1, lead: "cabinet",
      pieces: [{ id: "cabinet", model: plainBox([width, 0.9, 0.6]), relation: center }],
    }],
  }));
  for (const width of [0.6, 1.2]) {
    const result = run(width);
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const row = result.value.placements;
    assert.deepEqual(row.map(({ path }) => path[1]), ["unit-sink", "unit-prep", "unit-hob"]);
    assert.ok(nclose(row[2]!.frame.position.x - row[0]!.frame.position.x, 2 * (width + 0.1), 0.0005));
    assert.ok(row.every(({ bounds }) => nclose(bounds!.min.z, -3, 0.0005)));
  }
  const overflow = run(3);
  assert.equal(overflow.success, false);
  assert.ok(overflow.errors.some(({ reason }) => reason.includes("unit-hob") && reason.includes("1.2 m")));
  assert.equal(overflow.value!.placements.length, 3);
});

test("shelf panels leave 20 mm of play when only the box changes", () => {
  using compiler = new AutoMovieCompiler();
  const left = plainBox([0.04, 0.8, 0.5]);
  const right = plainBox([0.06, 0.8, 0.5]);
  const stool = plainBox([0.3, 0.5, 0.3]);
  const shelf = (box: IAutoMoviePartUse) => AutoMovieEnvironmentRoom.furnishedRoom({
    room: { type: "size", width: 1, depth: 3 },
    pieces: [
      { id: "left", model: left, relation: { type: "wall", wall: "-z", along: { align: "start" } } },
      { id: "box", model: box, relation: { type: "next", piece: "left", gap: 0.01 } },
      { id: "right", model: right, relation: { type: "next", piece: "box", gap: 0.01 } },
      { id: "stool", model: stool, relation: center },
    ],
  });
  const original = shelf({ part: plainBox([0.4, 0.3, 0.4]) });
  const drawn = (seed: number): IAutoMoviePartUse => ({
    seed,
    draw: {
      family: "crate", units: { width: "m" },
      bands: {
        width: {
          minimum: 0.45, maximum: 0.55, unit: "m",
          source: { type: "estimate", reason: "Range of storage crate widths" },
        },
      },
    },
    part: {
      type: "leaf", ports: {},
      element: {
        shape: { type: "box", width: { dimension: "width" }, height: 0.35, depth: 0.45 },
        color: "#ab8c54", roughness: 0.5, weight: { type: "measured", kg: 2 },
      },
    },
  });
  const check = (
    content: IAutoMovieEnvironmentFurnishing, expected?: number, overflow = false, session = compiler,
  ) => {
    const result = stand(session, content);
    assert.deepEqual(result.warnings ?? [], []);
    assert.equal(result.success, !overflow, JSON.stringify(!result.success && result.errors));
    if (!result.success) {
      assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [
        ["placement", "$.entries.room.content.pieces.right"],
      ]);
      const fault = result.errors[0]!;
      assert.match(fault.reason, /Wall "-z".*first nonfitting piece "right"/);
      assert.ok(typeof fault.value === "number" && nclose(fault.value, 0.03, 0.0005));
    }
    assert.ok(result.value);
    const row = result.value.placements;
    assert.deepEqual(row.map(({ path }) => path), ["left", "box", "right", "stool"].map((id) => ["room", id]));
    const box = row[1]!;
    assert.ok(box.model && box.bounds);
    const extent = session.model.product(box.model, { type: "restExtent" });
    assert.ok(extent.success, JSON.stringify(!extent.success && extent.errors));
    assert.deepEqual(extent.warnings ?? [], []);
    const width = extent.value.max.x - extent.value.min.x;
    if (expected === undefined) assert.ok(width >= 0.45 && width <= 0.55);
    else assert.ok(nclose(width, expected, 0.0005));
    const start = row[0]!.bounds!.max.x;
    const end = row[2]!.bounds!.min.x;
    assert.ok(nclose(start, -0.46, 0.0005));
    assert.ok(nclose(box.bounds.min.x - start, 0.01, 0.0005));
    assert.ok(nclose(end - box.bounds.max.x, 0.01, 0.0005));
    assert.ok(nclose(end - start, width + 0.02, 0.0005));
    for (const panel of row.slice(0, 3)) {
      assert.ok(nclose(panel.bounds!.min.y, 0, 0.0005));
      assert.ok(nclose(panel.bounds!.min.z, -1.5, 0.0005));
    }
    return { width, environment: result.value, row: row.map(({ frame, bounds }) => ({ frame, bounds })) };
  };
  const before = check(original, 0.4);
  const replacement = plainBox([0.6, 0.4, 0.45], { mount: "base", top: "lid", foot: "bottom" });
  const replaced = check(shelf({ part: replacement }), 0.6);
  const first = check(shelf(drawn(17)));
  const second = check(shelf(drawn(42)));
  assert.notEqual(first.width, second.width);
  // The two panels and both gaps take 120 mm of the one-metre wall.
  const exact = check(shelf({ part: plainBox([0.88, 0.3, 0.4]) }), 0.88);
  const tooWide = shelf({ part: plainBox([0.91, 0.3, 0.4]) });
  const overflow = check(tooWide, 0.91, true);
  assert.ok(nclose(exact.row[2]!.bounds!.max.x, 0.5, 0.0005));
  assert.ok(nclose(overflow.row[2]!.bounds!.max.x, 0.53, 0.0005));
  for (const { row, width } of [replaced, first, second, exact, overflow]) {
    for (const index of [0, 3]) {
      assert.deepEqual(row[index]!.frame, before.row[index]!.frame);
      assert.deepEqual(row[index]!.bounds, before.row[index]!.bounds);
    }
    const delta = width - before.width;
    assert.ok(nclose(row[1]!.frame.position.x - before.row[1]!.frame.position.x, delta / 2, 0.0005));
    assert.ok(nclose(row[2]!.frame.position.x - before.row[2]!.frame.position.x, delta, 0.0005));
  }
  assert.deepEqual(check(original, 0.4).row, before.row);
  const kept = compiler.environment.anchor({ environment: overflow.environment, path: ["room", "right"] });
  assert.ok(kept.success, JSON.stringify(!kept.success && kept.errors));
  assert.deepEqual(kept.value.frame, overflow.row[2]!.frame);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(check(tooWide, 0.91, true, fresh).row, overflow.row);
});

for (const [place, item, turn] of [["gym", "bench", false], ["office", "desk", true]] as const)
  test(place + " replaces one keyed " + item + " without renaming its neighbours", () => {
    using compiler = new AutoMovieCompiler();
    const cell = (id: string, width: number): IAutoMoviePartSpace => AutoMovieEnvironmentRoom.roomSpace({
      id, layout: { id: id + "-floor", type: "environment", entries: [] }, children: [], openings: [],
      pieces: [{ name: item, frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] }, part: plainBox([width, 0.8, 1]) }],
    });
    const row = (width: number) => {
      const line = AutoMovieEnvironmentSpine.compose({
        id: "line", spacing: 3, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] },
        cells: {
          name: "bay", keys: ["a", "b", "c"], space: cell("standard", 1),
          byKey: { b: { space: cell("middle", width) } },
        },
      });
      const result = compiler.environment.compile({
        type: "environment", id: place, entries: [],
        space: AutoMovieEnvironmentSpace.compose({
          id: place, places: [],
          children: [{ name: "row", space: line, frame: turn ? quarter : { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
        }),
      });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      return result.value.placements;
    };
    const before = row(1);
    const after = row(1.5);
    assert.deepEqual(after.map(({ path }) => path), ["a", "b", "c"].map((key) => ["row", "bay", key, item]));
    assert.deepEqual(after.map(({ frame }) => frame), before.map(({ frame }) => frame));
    for (const [i, p] of after.entries()) {
      assert.ok(nclose(p.frame.position[turn ? "x" : "z"], i * 3, 0.0005));
      const axis = turn ? "z" : "x";
      assert.ok(nclose(p.bounds!.max[axis] - p.bounds!.min[axis], i === 1 ? 1.5 : 1, 0.0005));
    }
  });

test("cafe turns one table with its seats by a quarter turn", () => {
  using compiler = new AutoMovieCompiler();
  const group = AutoMovieEnvironmentRoom.roomSpace({
    id: "group", children: [], openings: [], pieces: [],
    layout: { id: "group", type: "environment", entries: [{
      type: "place", id: "set", content: AutoMovieEnvironmentFocus.compose({
        room, focus: { id: "table", relation: center, model: plainBox([1.2, 0.7, 1]) },
        stations: { id: "seat", model: plainBox([0.4, 0.4, 0.4]), relation: { keys: ["a", "b", "c", "d"], gap: 0.4 } },
      }),
    }] },
  });
  const result = compiler.environment.compile({
    id: "cafe", type: "environment", entries: [],
    space: AutoMovieEnvironmentSpace.compose({
      id: "hall", places: [], children: [
        { name: "west", space: group, frame: { xyz: [-5, 0, 0], xyzw: [0, 0, 0, 1] } },
        { name: "east", space: group, frame: quarter },
      ],
    }),
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const places = result.value.placements;
  assert.equal(places.length, 10);
  for (const west of places.filter(({ path }) => path[0] === "west")) {
    const east = places.find(({ path }) => path[0] === "east" && path.slice(1).join("/") === west.path.slice(1).join("/"))!;
    assert.ok(nclose(east.frame.position.x, west.frame.position.z, 0.0005));
    assert.ok(nclose(east.frame.position.z, -(west.frame.position.x + 5), 0.0005));
  }
});

test("bedroom keeps the floor on both sides of the bed clear", () => {
  using compiler = new AutoMovieCompiler();
  const bed = {
    model: plainBox([2, 0.5, 2]), relation: { type: "wall", wall: "-z", withClear: true },
    clear: [{ name: "left aisle", side: "left", depth: 0.8 }, { name: "right aisle", side: "right", depth: 0.8 }],
  } as const;
  for (const x of [0, -1.4, 1.4]) {
    const result = stand(compiler, AutoMovieEnvironmentRoom.plannedRoom({
      room, slots: {
        bed,
        chest: {
          optional: true, model: x ? plainBox([0.4, 0.5, 0.4]) : undefined,
          relation: { type: "at", at: { x, z: -2 } },
        },
      },
    }));
    assert.equal(result.success, x === 0);
    if (!result.success)
      assert.ok(result.errors.some(({ reason }) => reason.includes(x > 0 ? "left aisle" : "right aisle")));
    assert.equal(result.value!.placements[0]!.bounds!.min.z, -3);
  }
});

test("living room faces the screen across a walking aisle", () => {
  using compiler = new AutoMovieCompiler();
  for (const gap of [1.2, 0.5]) {
    const result = stand(compiler, AutoMovieEnvironmentRoom.plannedRoom({
      room, slots: {
        screen: { model: plainBox([2, 1, 0.2]), relation: center },
        sofa: {
          model: plainBox([2, 0.8, 0.8]),
          relation: { type: "beside", piece: "screen", side: "front", faces: "toward", gap },
          clear: [{ name: "walking aisle", side: "front", depth: 1 }],
        },
      },
    }));
    assert.equal(result.success, gap >= 1);
    if (!result.success) assert.ok(result.errors.some(({ reason }) => reason.includes("walking aisle")));
    const sofa = result.value!.placements[1]!;
    assert.ok(nclose(sofa.frame.position.z, 0.5 + gap, 0.0005));
    assert.ok(nclose(Math.abs(sofa.frame.rotation.y), 1, 0.0005));
  }
});
