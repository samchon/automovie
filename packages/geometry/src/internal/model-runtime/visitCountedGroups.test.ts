import type { IAutoMovieCompilerFinding, IAutoMovieModelDeclaration as Model } from "@automovie/interface";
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

test("the visitor scopes both sides of skin covers and the lines driving their joints", () => {
  const count = { name: "ribs", value: 2, least: 2, reason: "Two sides." };
  const members: Model.IGroupBody[] = [];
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
