import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentGround,
  IAutoMovieErrorBase,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "vitest";

import {
  serviceRoute,
  teaRoom,
  teaService,
} from "../../../scaffold/production/src/examples/teaRoom";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

test("Ship one furnished example from both packages", () => {
  const files = AutoMovieCliScaffold.create({
    kind: "production", name: "tea", title: "Tea",
  });
  const source = "src/examples/teaRoom.ts";
  assert.equal(files[source], readFileSync(
    resolve(__dirname, "../../../scaffold/production", source), "utf8",
  ).replace(/\r\n/gu, "\n"));
  const { dependencies }: { dependencies: Record<string, string> } =
    JSON.parse(files["package.json"]!);
  for (const name of ["@automovie/archetypes", "@automovie/environments"])
    assert.equal(dependencies[name], "catalog:automovie");
  using compiler = new AutoMovieCompiler();
  const result = compiler.environment.compile({
    type: "environment", id: "tea",
    entries: [{ type: "place", id: "room", content: teaRoom() }],
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  assert.equal(result.value.placements.length, 5);
  assert.equal(new Set(result.value.placements.map(({ id }) => id)).size, 5);
});

function read<T, E extends IAutoMovieErrorBase, F>(answer: IAutoMovieResult<T, E, F>): T {
  if (!answer.success) assert.fail(JSON.stringify({ errors: answer.errors, warnings: answer.warnings }));
  return answer.value;
}

/** Compare occurrences independently of compilation and declaration order. */
function group(environment: IAutoMovieCompiledEnvironment, key: string) {
  return environment.placements.filter(({ path }) => path[0] === key)
    .map(({ id, path, frame, bounds }) => ({ id, path, frame, bounds }))
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

test("reports overlapping tables without losing the independently placed seats", () => {
  const room = teaRoom();
  const table = room.pieces!.find(({ id }) => id === "table")!;
  const faulty = { ...room, pieces: [...room.pieces!, { ...table, id: "duplicate" }] };
  using compiler = new AutoMovieCompiler();
  const compile = (owner: AutoMovieCompiler, content: typeof room) => owner.environment.compile({
    type: "environment", id: "tea",
    entries: [{ type: "place", id: "room", content }],
  });
  const original = read(compile(compiler, room));
  const damaged = compile(compiler, faulty);
  assert.ok(!damaged.success && damaged.value !== null);
  assert.equal(damaged.errors.length, 1);
  assert.match(damaged.errors[0]!.reason, /duplicate overlaps table/u);
  const seats = (place: IAutoMovieCompiledEnvironment) =>
    group(place, "room").filter(({ path }) => path[1] === "seat");
  assert.equal(seats(original).length, 4);
  assert.deepEqual(seats(damaged.value), seats(original));
  using fresh = new AutoMovieCompiler();
  const cold = compile(fresh, faulty);
  assert.ok(!cold.success);
  assert.deepEqual(damaged.errors, cold.errors);
  assert.deepEqual(damaged.warnings, cold.warnings);
  assert.deepEqual(group(read(compile(compiler, room)), "room"), group(original, "room"));
});

test("reuses a furnished set across shots", () => {
  const files = AutoMovieCliScaffold.create({ kind: "production", name: "tea", title: "Tea" });
  const source = files["src/examples/teaRoom.ts"]!;
  assert.ok(files["AGENTS.md"]!.includes(".agents/skills/development/modules.md#"));
  assert.ok(files[".agents/skills/development/modules.md"]!.includes("src/examples/teaRoom.ts"));
  assert.ok(source.includes('compiler.film.prepare("service")'));
  const imports = Array.from(source.matchAll(/from "([^"]+)"/gu), (match) => match[1]);
  assert.deepEqual(imports, ["@automovie/archetypes", "@automovie/environments", "@automovie/interface"]);
  const { dependencies }: { dependencies: Record<string, string> } = JSON.parse(files["package.json"]!);
  for (const name of [...imports, "@automovie/compiler", "@automovie/film"])
    assert.equal(dependencies[name!], "catalog:automovie");

  let layouts = 0;
  using compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute" && event.name === "environment.layout") ++layouts;
    },
  });
  const { environment, staging, sequence, sound } = teaService();
  read(compiler.replace([environment, staging, sequence]));
  const reader = compiler.environment;
  const original = read(reader.compile(environment.id));
  const aisle = group(original, "aisle");
  const window = group(original, "window");
  assert.equal(aisle.length, 5);
  assert.equal(window.length, 5);
  const film = read(compiler.film.prepare(sequence.id));
  const prepared = layouts;
  assert.ok(prepared > 0);
  const hum = AutoMovieFilmSound.prepareSoundSources({
    sound, production: film, frameRate: sequence.rate, totalFrames: 96,
  })?.roomTone?.kitchen;
  assert.deepEqual(hum?.warnings ?? [], []);
  assert.ok(hum?.place);
  const keys = hum.place.keys;
  assert.equal(keys[0]?.frame, 0);
  assert.ok(keys.some(({ frame, cut }) => frame === 48 && cut));
  assert.equal(keys.at(-1)?.frame, 95);
  // Read back across the cut too. The second shot must not change the first.
  for (const second of [1, 3, 1]) {
    const wide = second < 2;
    const { picture } = read(film.read(second));
    assert.ok(picture.type === "play");
    const { view } = picture;
    assert.equal(view.shotId, wide ? "wide" : "detail");
    assert.deepEqual(view.lighting?.lights.map(({ light }) => light.id),
      wide ? ["overhead", "side"] : ["side"]);
    const place = view.environment;
    assert.ok(place);
    assert.deepEqual(group(place, "aisle"), aisle);
    assert.deepEqual(group(place, "window"), window);
    assert.deepEqual(group(place, "kitchen"), group(original, "kitchen"));
    const rest = read(reader.anchor({ environment: place, path: ["kitchen", "tray", "rest"] }));
    assert.deepEqual(view.focusPoint, rest.frame.position);
    const kitchen = group(place, "kitchen");
    const counter = kitchen.find(({ path }) => path[1] === "counter");
    const tray = kitchen.find(({ path }) => path[1] === "tray");
    assert.ok(counter?.bounds && tray?.bounds);
    assert.ok(Math.abs(tray.bounds.min.y - counter.bounds.max.y) < 0.001);
    // Sound positions follow the listener. Both cameras face down the same axis.
    assert.deepEqual(view.camera.rotation, { x: 0, y: 0, z: 0, w: 1 });
    for (const key of keys.filter(({ frame }) => (frame < 48) === wide))
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(key.position[axis] + view.camera.position[axis] - counter.frame.position[axis]) < 0.001);

    const layers = read(reader.spaceLayers(place));
    assert.deepEqual(layers.flatMap(({ openings }) => openings.map(({ id }) => id)).sort(),
      ["ground/door", "ground/pass"]);
    assert.deepEqual(layers.flatMap(({ connectors }) => connectors.map(({ id }) => id)).sort(),
      wide ? ["ground/door", "ground/pass"] : ["ground/pass"]);
    const door = read(reader.fixture({ environment: place, path: ["house", "ground", "door"] }));
    assert.equal(door.jointIds.length, 1);
    const world = read(reader.collisionWorld(place));
    const obstacles = new Set([...world.anchored, ...world.movable].map(({ entryId }) => entryId));
    for (const id of [door.entryId, counter.id, tray.id, ...aisle.map(({ id }) => id), ...window.map(({ id }) => id)])
      assert.ok(obstacles.has(id), id);
    for (const [room, z] of [["prep", -2], ["hall", 2]] as const) {
      const floor: IAutoMovieEnvironmentGround | null = read(reader.ground({
        environment: place, spaceId: "tea/house/ground/" + room, x: 0, z,
      }));
      assert.equal(floor?.acoustic, "wood");
    }
    const route = read(serviceRoute(reader, place));
    assert.deepEqual(route.pieces.map(({ connectorId }) => connectorId), ["tea/house/ground/pass"]);
    if (wide) {
      const { links } = read(reader.routeGraph(place));
      const width = links.find(({ connectorId }) => connectorId === door.entryId)?.sections[0]?.width;
      assert.ok(typeof width === "number" && width >= 0.5 && width < 1, "Open door fits the server alone");
    }
  }
  assert.equal(layouts, prepared, "Sampling the shots and sound reuses the prepared layouts");

  const single = teaService().environment;
  const entry = single.entries.find(({ id }) => id === "window");
  assert.ok(entry?.type === "place" && entry.content.type === "furnishing");
  const pieces = entry.content.pieces!;
  const seat = pieces.find(({ id }) => id === "seat");
  assert.ok(seat?.relation.type === "outline");
  seat.relation = {
    ...seat.relation,
    byKey: { north: { part: AutoMovieArchetypeSeat.part({ kind: "stool", mass: 5 }) } },
  };
  const replaced = read(reader.compile(single));
  const seats = group(replaced, "window");
  assert.deepEqual(seats.map(({ id }) => id), window.map(({ id }) => id));
  const north = seats.findIndex(({ path }) => path[2] === "north");
  assert.ok(north >= 0);
  assert.notEqual(seats[north]!.bounds!.max.y, window[north]!.bounds!.max.y);
  assert.deepEqual(seats.filter((_, index) => index !== north), window.filter((_, index) => index !== north));
  assert.deepEqual(group(replaced, "aisle"), aisle);
  assert.deepEqual(group(read(reader.compile(environment.id)), "window"), window);

  for (const choice of ["stools", null, "chairs"] as const) {
    const edited = read(reader.compile(teaService({ window: choice }).environment));
    assert.deepEqual(group(edited, "aisle"), aisle);
    assert.deepEqual(group(edited, "kitchen"), group(original, "kitchen"));
    const changed = group(edited, "window");
    if (choice === null) assert.deepEqual(changed, []);
    else if (choice === "chairs") assert.deepEqual(changed, window);
    else {
      assert.deepEqual(changed.map(({ id }) => id), window.map(({ id }) => id));
      assert.deepEqual(changed.find(({ path }) => path[1] === "table"),
        window.find(({ path }) => path[1] === "table"));
      assert.equal(changed.filter(({ bounds }, i) => bounds?.max.y !== window[i]!.bounds?.max.y).length, 4);
    }
  }
});
