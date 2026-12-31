import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentEntry, IAutoMoviePartSpace, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentFeature,
  AutoMovieEnvironmentGround,
  AutoMovieEnvironmentSite,
  AutoMovieEnvironmentStructure,
} from "../../index";
import { plainBox } from "./place-changes/plainBox";

type Gate = "closed" | "open";

const finish = { color: "#887766", roughness: 0.6 };
const box = plainBox([0.4, 0.4, 0.4]);
const axes = { gate: ["closed", "open"] } as const;
const terrain = { width: 20, depth: 20, relief: { type: "plane" }, tolerance: 0.01, finish } as const;
const lift = {
  car: { part: plainBox([1, 0.2, 1]) }, entrances: { front: { site: "top" } },
  build: { wall: 0.05, slab: 0.05, landing: finish, shaft: finish },
  rest: { stop: "low", doors: "closed" }, gap: 0.15, landingDepth: 1.5, unlocking: 0.35,
} as const;

/** Half a turn about the vertical after which the origin lies 10 m along X. */
const turn = { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } } as const;
const turnedBy = ({ x, y, z }: IAutoMovieVector3) => ({ x: 10 - x, y, z: -z });

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(nclose(actual.x, expected.x, 0.0005) && nclose(actual.y, expected.y, 0.0005) &&
    nclose(actual.z, expected.z, 0.0005), JSON.stringify({ actual, expected }));
}

function inspect(owner: AutoMovieCompiler, space: IAutoMoviePartSpace) {
  const api = owner.environment;
  const result = api.compile({ type: "environment", id: "yard", entries: [], space });
  const errors = result.success ? [] : result.errors;
  assert.ok(result.value, JSON.stringify(errors));
  const anchors = api.anchors(result.value);
  const graph = api.routeGraph(result.value);
  assert.ok(anchors.value && graph.value, JSON.stringify(errors));
  return {
    errors: errors.map(({ kind, segments, value, reason }) => ({ kind, segments, value, reason })),
    placed: result.value.placements.map(({ path, frame }) => ({ path, frame })),
    anchors: anchors.value.map(({ path, frame }) => ({ path, frame })),
    widths: graph.value.links.map(({ sections }) => sections.map(({ width }) => width)),
  };
}

type Shot = ReturnType<typeof inspect>;

/** Read a used session and check it against a new one. */
function edited(owner: AutoMovieCompiler, space: IAutoMoviePartSpace): Shot {
  using fresh = new AutoMovieCompiler();
  const shot = inspect(owner, space);
  assert.deepEqual(inspect(fresh, space), shot);
  return shot;
}

function at(
  rows: readonly { readonly path: readonly string[]; readonly frame: { readonly position: IAutoMovieVector3 } }[],
  ...path: string[]
): IAutoMovieVector3 {
  const hits = rows.filter((row) => JSON.stringify(row.path) === JSON.stringify(path));
  assert.equal(hits.length, 1, JSON.stringify({ path, rows: rows.map((row) => row.path) }));
  return hits[0]!.frame.position;
}

const mark = (x: number, when?: IAutoMovieEnvironmentEntry["when"], id = "mark"): IAutoMovieEnvironmentEntry => ({
  type: "place", id, place: { offset: { x, y: 0, z: 1 } }, content: { type: "object", model: { part: box } },
  ...(when === undefined ? {} : { when }),
});
const post = { name: "post", frame: { xyz: [-5, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: box } } as const;

const kinds = ["Site.terrain", "Site.passage", "Structure.building", "Structure.lift"] as const;

function layoutSpace(
  kind: typeof kinds[number], entries: readonly IAutoMovieEnvironmentEntry[], gate: Gate = "closed", turned = false,
): IAutoMoviePartSpace {
  const common = { id: "land", entries, axes, choices: { gate }, places: [post], ...(turned ? { frame: turn } : {}) };
  if (kind === "Site.terrain") return AutoMovieEnvironmentSite.terrain({ ...common, terrain });
  if (kind === "Structure.building") return AutoMovieEnvironmentStructure.building({ ...common, building: {
    color: finish.color, wallThickness: 0.15, slabThickness: 0.1,
    levels: [{ id: "ground", height: 3, rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 5, depth: 4 } } } }],
  } });
  if (kind === "Structure.lift")
    return AutoMovieEnvironmentStructure.lift({ ...common, lift: { ...lift, stops: { low: 0, high: 3 } } });
  const bank = (id: string, z: number): IAutoMovieEnvironmentEntry => ({
    type: "place", id, place: { offset: { x: 0, y: 0, z } },
    content: { type: "mass", outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 }, height: 1, finish },
  });
  return AutoMovieEnvironmentSite.passage({
    ...common, entries: [bank("near", 0), bank("far", 4), ...entries],
    passages: ([["closed", 0.8], ["open", 1.2]] as const).map(([option, width]) => ({
      id: "span", when: { axis: "gate", option },
      passage: { from: ["near"], to: ["far"], form: { type: "bridge", thickness: 0.1 }, width, color: finish.color },
    })),
  });
}

for (const kind of kinds) {
  test(kind + " selects one of two entries with one id and turns the layout alone", () => {
    using owner = new AutoMovieCompiler();
    const entries = [mark(30, { axis: "gate", option: "closed" }), mark(34, { axis: "gate", option: "open" })];
    const read = (gate: Gate, turned: boolean) => edited(owner, layoutSpace(kind, entries, gate, turned));
    const first = read("closed", false);
    for (const [gate, turned] of [
      ["closed", false], ["open", false], ["open", true], ["closed", true], ["closed", false],
    ] as const) {
      const shot = read(gate, turned);
      assert.deepEqual(shot.errors, []);
      const place = { x: gate === "open" ? 34 : 30, y: 0, z: 1 };
      near(at(shot.placed, "mark"), turned ? turnedBy(place) : place);
      // A place of the space itself stays where it was while the layout turns.
      assert.deepEqual(at(shot.placed, "post"), { x: -5, y: 0, z: 0 });
      if (kind === "Site.passage") {
        assert.equal(shot.widths.length, 2);
        assert.deepEqual([...new Set(shot.widths.flat())], [gate === "open" ? 1.2 : 0.8]);
      }
      const rest = (one: Shot) => one.placed.filter(({ path }) => path[0] !== "mark" && path[0] !== "span");
      assert.equal(rest(shot).length, rest(first).length);
      for (const [i, { path, frame }] of rest(shot).entries()) {
        const before = rest(first)[i]!;
        assert.deepEqual(path, before.path);
        near(frame.position, turned && path[0] !== "post" ? turnedBy(before.frame.position) : before.frame.position);
      }
    }
    assert.deepEqual(read("closed", false), first);
  });

  test(kind + " leaves out an entry of an unknown axis or a repeated id and keeps the others", () => {
    using owner = new AutoMovieCompiler();
    const sound = [mark(30), mark(38, undefined, "other")];
    const before = edited(owner, layoutSpace(kind, sound));
    assert.deepEqual(before.errors, []);
    const lost = layoutSpace(kind, [...sound, mark(34, { axis: "season", option: "winter" }, "lost")]);
    const index = lost.layout!.entries.findIndex(({ id }) => id === "lost");
    const unknown = edited(owner, lost);
    assert.deepEqual(unknown.errors, [{
      kind: "reference", segments: ["space", "layout", "entries", index, "when", "axis"], value: "season",
      reason: "Unknown selection.",
    }]);
    assert.deepEqual({ ...unknown, errors: [] }, before);
    const repeated = edited(owner, layoutSpace(kind, [...sound, mark(34)]));
    assert.ok(repeated.errors.length > 0);
    assert.ok(repeated.errors.every(({ kind, value }) => kind === "duplicate" && value === "mark"),
      JSON.stringify(repeated.errors));
    assert.deepEqual({ ...repeated, errors: [] }, before);
    assert.deepEqual(edited(owner, layoutSpace(kind, sound)), before);
  });
}

test("Structure.lift follows the anchor of the entry selected for its stop in a turned layout", () => {
  using owner = new AutoMovieCompiler();
  const make = (
    stops: AutoMovieEnvironmentStructure.ILiftSpaceProps["lift"]["stops"],
    entries: readonly IAutoMovieEnvironmentEntry[], gate: Gate, turned: boolean,
  ) => AutoMovieEnvironmentStructure.lift({
    id: "tower", liftId: "hoist", lift: { ...lift, stops }, entries, axes, choices: { gate },
    ...(turned ? { frame: turn } : {}),
  });
  // A stop at a stated height gives the axis on which an anchored sill has to lie.
  const measured = edited(owner, make({ low: 0, deck: 3, roof: 7 }, [], "closed", false));
  assert.deepEqual(measured.errors, []);
  const sill = measured.anchors.find(({ path }) => path.join("/") === "hoist/stops/deck")!.frame;
  near(sill.position, { ...sill.position, y: 3 });
  const ledge = (option: Gate, y: number): IAutoMovieEnvironmentEntry => ({
    type: "place", id: "ledge", when: { axis: "gate", option }, place: { offset: { x: 20, y: 0, z: 0 } },
    content: AutoMovieEnvironmentFeature.model({ model: { part: box }, anchors: { sill: {
      position: { x: sill.position.x - 20, y, z: sill.position.z }, rotation: sill.rotation,
    } } }),
  });
  const ledges = [ledge("closed", 3), ledge("open", 3.5)];
  const read = (gate: Gate, turned: boolean) =>
    edited(owner, make({ low: 0, deck: { anchor: ["ledge", "sill"] }, roof: 7 }, ledges, gate, turned));
  const first = read("closed", false);
  for (const [gate, turned] of [
    ["closed", false], ["open", false], ["open", true], ["closed", true], ["closed", false],
  ] as const) {
    const shot = read(gate, turned);
    assert.deepEqual(shot.errors, []);
    for (const [stop, y] of [["low", 0], ["deck", gate === "open" ? 3.5 : 3], ["roof", 7]] as const) {
      const expected = { ...sill.position, y };
      near(at(shot.anchors, "hoist", "stops", stop), turned ? turnedBy(expected) : expected);
    }
  }
  assert.deepEqual(read("closed", false), first);
});

const landmark = (
  id: string, x: number, when?: AutoMovieEnvironmentGround.ILandmark["when"],
): AutoMovieEnvironmentGround.ILandmark => ({
  point: { id, at: { x, z: 1 } }, by: ["foot"], content: { type: "object", model: { part: box } },
  ...(when === undefined ? {} : { when }),
});
const yard = (
  landmarks: readonly AutoMovieEnvironmentGround.ILandmark[], gate: Gate = "open", turned = false,
) => AutoMovieEnvironmentGround.compose({
  id: "yard", terrain, paths: [], landmarks, axes, choices: { gate }, ...(turned ? { frame: turn } : {}),
});

test("Ground.compose removes a conditional landmark, keeps its point and turns both with the layout", () => {
  using owner = new AutoMovieCompiler();
  const landmarks = [landmark("bench", 2, { axis: "gate", option: "open" }), landmark("lamp", 5)];
  const read = (gate: Gate, turned: boolean) => edited(owner, yard(landmarks, gate, turned));
  const first = read("open", false);
  // The block is 0.4 m high and stands by its foot.
  const stands = (x: number, turned: boolean, y = 0.2) => turned ? turnedBy({ x, y, z: 1 }) : { x, y, z: 1 };
  for (const [gate, turned] of [
    ["open", false], ["closed", false], ["closed", true], ["open", true], ["open", false],
  ] as const) {
    const shot = read(gate, turned);
    assert.deepEqual(shot.errors, []);
    near(at(shot.placed, "lamp"), stands(5, turned));
    near(at(shot.anchors, "ground", "amenities", "bench"), stands(2, turned, 0));
    near(at(shot.anchors, "ground", "amenities", "lamp"), stands(5, turned, 0));
    if (gate === "open") near(at(shot.placed, "bench"), stands(2, turned));
    else assert.ok(!shot.placed.some(({ path }) => path[0] === "bench"));
  }
  assert.deepEqual(read("open", false), first);
});

test("Ground.compose reports an unknown axis and a repeated landmark and keeps the literal names beside them", () => {
  using owner = new AutoMovieCompiler();
  const sound = [landmark("gate/lamp", 2), landmark("gate", 5)];
  const before = edited(owner, yard(sound));
  assert.deepEqual(before.errors, []);
  near(at(before.placed, "gate/lamp"), { x: 2, y: 0.2, z: 1 });
  near(at(before.placed, "gate"), { x: 5, y: 0.2, z: 1 });
  const unknown = edited(owner, yard([...sound, landmark("bench", 8, { axis: "season", option: "winter" })]));
  assert.deepEqual(unknown.errors, [{
    kind: "reference", segments: ["space", "layout", "entries", 3, "when", "axis"], value: "season",
    reason: "Unknown selection.",
  }]);
  assert.deepEqual(unknown.placed, before.placed);
  near(at(unknown.anchors, "ground", "amenities", "bench"), { x: 8, y: 0, z: 1 });
  const repeated = edited(owner, yard([...sound, landmark("gate", 8)]));
  assert.ok(repeated.errors.some(({ kind, value }) => kind === "duplicate" && value === "gate"),
    JSON.stringify(repeated.errors));
  assert.deepEqual(repeated.placed.map(({ path }) => path), before.placed.map(({ path }) => path));
  assert.deepEqual(at(repeated.placed, "gate/lamp"), at(before.placed, "gate/lamp"));
  assert.deepEqual(edited(owner, yard(sound)), before);
});
