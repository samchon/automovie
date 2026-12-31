import type { IAutoMovieCompilerFinding, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

test("model inspection selects nested groups before validating their counts", () => {
  const count = { name: "rows", value: 3, least: 1, reason: "Whole rows." };
  const single = { ...count, value: 1 };
  const invalid = { ...count, value: -1 };
  const names: string[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];
  AutoMovieGeometryModel.visitModelGroups([
    { index: "i", count, each: { groups: [
      {
        index: "j", count: single, enabled: { operator: ">", left: { dimension: "{i}" }, right: 0 },
        each: { parts: [{ id: "panel{i}", shape: { type: "sphere", radius: 1 } }] },
      },
      { index: "k", count: invalid, enabled: { operator: ">", left: { dimension: "{i}" }, right: 2 } },
    ] } },
    { index: "off", count: invalid, when: { axis: "mode", option: "off" }, enabled: 2 },
    { index: "bad", count: invalid, enabled: 2 },
    { index: "missing", count: invalid, enabled: { dimension: "{i}" } },
  ], { mode: "on" }, (finding) => errors.push(finding), (body) => {
    for (const part of body.parts ?? []) names.push(part.id);
  });
  assert.deepEqual(names, ["panel1", "panel2"]);
  assert.deepEqual(errors.map(({ producer, kind, segments, value }) => [producer, kind, segments, value]), [
    ["model.bind", "range", ["groups", 2, "enabled"], 2],
    ["model.bind", "range", ["groups", 3, "enabled"], null],
  ]);
});

test("a rejected group is left unread, and selected places alone are visited however many members there are", (): void => {
  const part = (id: string): IAutoMovieModelDeclaration.IGroupBody => ({ parts: [{ id, shape: { type: "sphere", radius: 1 } }] });
  const visit = (groups: readonly IAutoMovieModelDeclaration.IGroup[], mode: string, also?: () => void): string[] => {
    const names: string[] = [];
    AutoMovieGeometryModel.visitModelGroups(groups, { mode }, (finding) => assert.fail(finding.reason), (body) => {
      for (const { id } of body.parts ?? []) names.push(id);
      also?.();
    });
    return names;
  };

  const read = { enabled: 0, body: 0 };
  const guarded: readonly IAutoMovieModelDeclaration.IGroup[] = [{
    index: "i", count: { name: "rows", value: 2, least: 1, reason: "Whole rows." },
    each: { groups: [{
      index: "j", when: { axis: "mode", option: "on" },
      get enabled(): IAutoMovieModelDeclaration.IGroup["enabled"] {
        ++read.enabled;
        return { operator: ">", left: { dimension: "{i}" }, right: 0 };
      },
      count: { name: "pins", value: 1, least: 1, reason: "Whole pins." },
      get each(): IAutoMovieModelDeclaration.IGroupBody {
        ++read.body;
        return part("pin{i}");
      },
    }] },
  }];
  // The choice rejects both rows, or the condition rejects the first of them.
  assert.deepEqual(visit(guarded, "off"), []);
  assert.deepEqual(read, { enabled: 0, body: 0 });
  assert.deepEqual(visit(guarded, "on"), ["pin1"]);
  assert.equal(read.enabled, 2);
  const once: number = read.body;
  assert.ok(once > 0);
  assert.deepEqual(visit(guarded, "off"), []);
  assert.deepEqual(read, { enabled: 2, body: once });

  /** The group asks for `each` once to choose its places, and once more at each place. */
  const places = (value: number, each?: IAutoMovieModelDeclaration.IGroupBody) => {
    let reads: number = 0;
    const groups: readonly IAutoMovieModelDeclaration.IGroup[] = [{
      index: "i", count: { name: "posts", value, least: 1, reason: "Whole posts." },
      get each(): IAutoMovieModelDeclaration.IGroupBody | undefined {
        ++reads;
        return each;
      },
      atFirst: part("first{i}"), atSecond: part("second{i}"), atMiddle: part("middle{i}"), atLast: part("last{i}"),
    }];
    // A walk started inside a callback has indices of its own.
    const names: string[] = visit(groups, "on", () =>
      assert.deepEqual(visit(guarded, "on"), ["pin1"]));
    return { names, visited: reads - 1 };
  };
  const nine = { names: ["first0", "second1", "middle4", "last8"], visited: 4 };
  assert.deepEqual(places(9), nine);
  assert.deepEqual(places(17), { names: ["first0", "second1", "middle8", "last16"], visited: 4 });
  assert.deepEqual(places(18), { names: ["first0", "second1", "last17"], visited: 3 });
  assert.deepEqual(places(1), { names: ["middle0", "first0", "last0"], visited: 1 });
  assert.deepEqual(places(9), nine);
  // A body for every member asks for all of them.
  assert.equal(places(17, part("post{i}")).visited, 17);
});

test("a body keeps one node for a shared size, and a wrong count is told once for all members", (): void => {
  const radius: IAutoMovieModelDeclaration.IExpression<string> = { operator: "*", left: { dimension: "{i}" }, right: 0.5 };
  const rows = (value: number): readonly IAutoMovieModelDeclaration.IGroup[] => [{
    index: "i", first: 1, count: { name: "rows", value, least: 1, reason: "Whole rows." },
    each: {
      parts: ["a{i}", "b{i}"].map((id) => ({ id, shape: { type: "sphere", radius } })),
      groups: [{ index: "j", count: { name: "pins", value: 0.5, least: 1, reason: "Whole pins." } }],
    },
  }];
  for (const value of [2, 4, 2]) {
    const told: (readonly (string | number)[])[] = [];
    const bodies: IAutoMovieModelDeclaration.IGroupBody[] = [];
    AutoMovieGeometryModel.visitModelGroups(rows(value), {}, ({ segments }) => told.push(segments), (body) => bodies.push(body));
    assert.deepEqual(told, [["groups", 0, "each", "groups", 0, "count", "pins"]]);
    assert.equal(bodies.length, value);
    for (const [at, { parts }] of bodies.entries()) {
      const nodes = parts!.map(({ shape }) => shape.type === "sphere" ? shape.radius : assert.fail(shape.type));
      assert.deepEqual(nodes[0], { operator: "*", left: at + 1, right: 0.5 });
      assert.equal(nodes[0], nodes[1]);
    }
  }
});

test("the visitor scopes both sides of skin covers and the lines driving their joints", () => {
  const count = { name: "ribs", value: 2, least: 2, reason: "Two sides." };
  const members: IAutoMovieModelDeclaration.IGroupBody[] = [];
  AutoMovieGeometryModel.visitModelGroups([{
    index: "rib", first: 1, count,
    each: {
      skinCovers: { "shell{rib}": { 0: { parts: ["sector-{rib}"], bones: ["stem-{rib}"] } } },
      parts: [{ id: "rib-{rib}", shape: { type: "sphere", radius: 1 }, material: "wood-{rib}" }],
      rig: { couplings: [{
        type: "line", id: "pull-{rib}", line: "stretcher-{rib}",
        leader: { of: "hub" }, follower: { of: "rib-{rib}" },
      }] },
    },
    beforeLast: { skinTubes: { "web{rib}": [{
      type: "cover", parts: ["rib-{rib}", "rib-{rib.next}"], bones: ["rib-{rib}", "rib-{rib.next}"],
    }] } },
    atLast: { skinTubes: { "web{rib}": [{
      type: "cover", parts: ["rib-{rib}", "rib-{rib.first}"], bones: ["rib-{rib}", "rib-{rib.first}"],
    }] } },
  }], {}, (finding) => assert.fail(finding.reason), (body) => members.push(body));
  assert.deepEqual(members.map(({ skinCovers, skinTubes }) => skinCovers ?? skinTubes), [
    { shell1: { 0: { parts: ["sector-1"], bones: ["stem-1"] } } },
    { web1: [{ type: "cover", parts: ["rib-1", "rib-2"], bones: ["rib-1", "rib-2"] }] },
    { shell2: { 0: { parts: ["sector-2"], bones: ["stem-2"] } } },
    { web2: [{ type: "cover", parts: ["rib-2", "rib-1"], bones: ["rib-2", "rib-1"] }] },
  ]);
  assert.deepEqual(members[2]!.rig!.couplings, [{
    type: "line", id: "pull-2", line: "stretcher-2", leader: { of: "hub" }, follower: { of: "rib-2" },
  }]);
  assert.equal(members[2]!.parts![0]!.material, "wood-{rib}");
});
