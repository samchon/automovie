import type { IAutoMovieCompilerRequest, IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { resolvePartSpace } from "../part-model/resolvePartSpace";
import { pathValue } from "../path-tree/pathValue";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { digestTestContent } from "../test/model/digestTestContent";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { environmentFrame } from "./environmentFrame";
import { environmentKey } from "./environmentKey";
import { environmentLayout } from "./environmentLayout";
import { prepareRoomFaces } from "./prepareRoomFaces";
import { readEnvironmentSpace } from "./readEnvironmentSpace";

test("a cut layout and a jointed installation retain the same literal child path under a world frame", () => {
  const { view } = createCachedModelHarness();
  const request = {
    model: view,
    run: (_: unknown, ask: (context: unknown) => unknown) => ask({}),
  } as unknown as IAutoMovieCompilerRequest;
  const wing = saloonSpace("wing");
  const space: IAutoMoviePartSpace = {
    type: "space", id: "store", places: [],
    children: [{ name: "one/west", frame: { xyz: [12, 0, 0], xyzw: [0, 0, 0, 1] }, space: wing }],
  };
  const errors: readEnvironmentSpace.Finding[] = [];
  let calls = 0;
  const included = readEnvironmentSpace(request, { target: "environment", id: "yard" }, space,
    (_, key) => {
      ++calls;
      assert.deepEqual(key.replaced, []);
      const result = resolvePartSpace({ space: key.space });
      assert.ok(result.success);
      return { success: true, value: result.value };
    },
    (source) => {
      assert.equal(source.frame, undefined);
      return { success: true, value: { source, models: { next: new Map() }, scope: [] } };
    },
    errors, []);
  assert.equal(calls, 1);
  assert.deepEqual(errors, []);
  const child = included.layouts![0]!;
  const root = { scope: [], models: { next: new Map() },
    source: { type: "environment" as const, id: "yard", entries: [] } };
  const moved = { ...child, frame: environmentFrame({ x: 20, y: 0, z: 0 }) };
  assert.notEqual(digestTestContent(environmentKey({ ...root, layouts: [child] })),
    digestTestContent(environmentKey({ ...root, layouts: [moved] })));
  const state = environmentLayout({
    ...included, scope: [], models: { next: new Map() },
    source: { type: "environment", id: "yard", frame: environmentFrame({ x: 3, y: 0, z: 0 }), entries: [] },
  }, digestTestContent, (fault) => assert.fail(fault.message));
  const crate = state.layout.placements.find(({ id }) => id === "yard/one%2Fwest/crate");
  assert.deepEqual(crate?.path, ["one/west", "crate"]);
  assert.equal(crate?.frame.position.x, 16);
  const installed = state.layout.placements.find(({ id }) => id === "yard/one%2Fwest/wing/ground/saloon");
  assert.ok(installed?.model);
  assert.deepEqual(installed.path, ["one/west", "wing", "ground", "saloon"]);
  assert.equal(installed.frame.position.x, 19);
  const anchors = state.anchors.filter(({ path }) => JSON.stringify(path) === JSON.stringify(installed.path));
  assert.equal(anchors.length, 1);
  assert.equal(anchors[0]!.frame.position.x, 19);
  assert.ok(state.layout.spaces.some(({ path }) => path[0] === "one/west" && path[3] === "hall"));
  assert.ok(state.collisions.some(({ entryId }) => entryId === installed.id));
  const joints = view.product(installed.model, { type: "joints" });
  assert.ok(joints.success);
  assert.equal(joints.value.length, 2);
  assert.equal(state.drawings.filter((d) => d.placement === installed.id).length, 1);
  assert.deepEqual(pathValue(state.fixtures, installed.path)?.jointIds, joints.value.map((j) => j.id));
  assert.deepEqual(state.links.filter((l) => l.connectorId === installed.id).map((l) => l.fixtureId),
    [installed.id, installed.id]);
  const faces = prepareRoomFaces(state);
  const cut = state.rooms.flatMap(({ spaceId }) => faces(spaceId).flatMap((face) =>
    face.openings.filter((o) => o.placement === installed.id)));
  assert.equal(cut.length, 2);
  for (const side of cut)
    assert.ok(Math.abs(side.fill.reduce((sum, v) => sum + v.area, 0) - 1.08) < 1e-8, JSON.stringify(side.fill));
  const ports = {
    from: ["one/west", "wing", "ground", "hall"],
    to: ["one/west", "wing", "ground", "bar"],
    control: ["one/west", "wing", "ground", "saloon"],
  } as const;
  const faults: (readonly (string | number)[])[] = [];
  const timed = environmentLayout({
    ...included, ...root, source: { ...root.source, links: [
      { ...ports, id: "cross", duration: 2.01 },
      { ...ports, id: "instant", duration: 0, direction: "forward" },
      { ...ports, id: "default", direction: "backward" },
      { ...ports, id: "bad", control: ["missing"] },
      { ...ports, id: "negative", duration: -1 },
    ] },
  }, digestTestContent, (fault) => faults.push(fault.segments));
  assert.deepEqual(faults, [["links", "bad", "control"], ["links", "negative", "duration"]]);
  const directed = timed.links.filter((l) => l.connectorId !== installed.id);
  assert.deepEqual(directed.map((l) => [l.connectorId, l.duration, l.fixtureId]), [
    ["cross", 2.01, installed.id], ["cross", 2.01, installed.id],
    ["instant", 0, installed.id], ["default", undefined, installed.id],
  ]);
  assert.ok(!("duration" in directed[3]!));
  const reader = view.prepare(installed.model, { tables: ["pose"], sites: [] });
  assert.ok(reader.success);
  assert.ok(reader.value.read({ type: "pose", state: {} }).success);
});
