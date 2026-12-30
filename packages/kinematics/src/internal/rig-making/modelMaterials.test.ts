import type { IAutoMovieModelFriction, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { modelSource } from "../test/modelSource";
import { modelMaterials } from "./modelMaterials";
import { ownSurface } from "./ownSurface";

const pair = (against: string, rest: number, kinetic: number = rest): IAutoMovieModelFriction =>
  ({ against, static: rest, kinetic, source: "test" });
const ball = (id: string, material: string) => ({
  kind: "sphere", id, material, radius: 1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const);
const links: readonly IAutoMovieRigLink[] = [{ id: "root", mass: null, solids: [ball("a", "felt"), ball("b", "slate"), ball("c", "tin")] }];

describe("The materials of a model", (): void => {
  test.each([8, 16])("%i stated sites share the declared surface even without a collider", (count) => {
    const base = modelSource({
      fixedParts: ["axle"], solids: { axle: [ball("axle", "metal")] }, masses: { axle: 2 },
      substances: {
        felt: { id: "felt", friction: [pair("felt", 0.7, 0.5)] },
        cloth: { id: "cloth", friction: [] },
        unused: { id: "unused", friction: [] },
      },
    });
    const original = AutoMovieKinematicsRigMaking.model(base).value;
    const on = { type: "link" as const, id: original.links[0]!.id, frame: ball("axle", "metal").transform };
    const make = (material: string) => AutoMovieKinematicsRigMaking.model({
      ...base,
      statedRig: {
        sites: Array.from({ length: count }, (_, i) => ({
          id: "pad" + i, on, material, surface: { type: "point" as const },
        })),
        materials: [{ id: "felt", restitution: 0.2 }],
      },
    }).value;
    const made = make("felt");
    const check = AutoMovieKinematicsRigAdmission.admit({ rig: made });
    assert.ok(check.success, JSON.stringify(check));
    assert.deepEqual(made.materials?.map(({ id }) => id), ["metal", "felt"]);
    assert.deepEqual(made.materials?.[1], { id: "felt", friction: 0.7, sliding: 0.5, restitution: 0.2 });
    assert.equal(made.sites?.length, count);
    const plain = make("cloth");
    assert.ok(AutoMovieKinematicsRigAdmission.admit({ rig: plain }).success);
    assert.deepEqual(plain.materials?.map(({ id }) => id), ["metal", "cloth", "felt"]);
    const missing = AutoMovieKinematicsRigAdmission.admit({ rig: make("unknown") });
    assert.ok(!missing.success);
    assert.equal(missing.errors.filter(({ value }) => value === "unknown").length, count);
    assert.deepEqual(make("felt"), made);
  });

  test.each([16, 32])("indexes incoming and overridden friction once across %i surfaces", (count) => {
    const ids = Array.from({ length: count }, (_, i) => "part" + i);
    let reads = 0;
    const measured = (against: string, value: number): IAutoMovieModelFriction => ({
      ...pair(against, value),
      get against() { ++reads; return against; },
    });
    const source = ownSurface(modelSource({
      solids: Object.fromEntries(ids.map((id) => [id, [ball(id, id + "Base")]])),
      substances: {
        ...Object.fromEntries(ids.map((id, i) => [id + "Base", {
          id: id + "Base",
          friction: i ? [] : ids.map((other) => measured(other, 0.2)),
        }])),
        ice: { id: "ice", friction: ids.map((id) => measured(id + "Base", 0.1)) },
        tin: { id: "tin", friction: ids.map((id) => measured(id + "Base", 0.3)) },
      },
      frictions: Object.fromEntries(ids.map((id, i) => [
        id, i ? [measured("tin", 0.6)] : [measured("tin", 0.6), ...ids.map((other) => measured(other, 0.9))],
      ])),
    }));
    assert.ok(reads <= 16 * count, String(reads));
    for (const [i, id] of ids.entries()) {
      assert.equal(source.solids[id]![0]!.material, id + "#surface");
      assert.deepEqual(source.substances[id + "#surface"]!.friction, [
        pair("tin", 0.6), ...(i ? [] : ids.map((other) => pair(other, 0.9))), pair("ice", 0.1),
      ]);
    }
  });

  test("a directionless drag measurement reports its failure and preserves the usable links", () => {
    const source = modelSource({
      fixedParts: ["a"], solids: { a: [ball("a", "felt")] }, masses: { a: 1 },
    });
    const first = AutoMovieKinematicsRigMaking.model(source);
    const invalid = AutoMovieKinematicsRigMaking.model({
      ...source, drag: { coefficient: 1, area: 1, out: { x: 0, y: 0, z: 0 } },
    });
    assert.equal(invalid.success, false);
    assert.deepEqual(invalid.errors.map(({ kind, value }) => [kind, value]), [["range", [0, 0, 0]]]);
    assert.deepEqual(invalid.value.links, first.value.links);
    assert.deepEqual(AutoMovieKinematicsRigMaking.model(source), first);
  });

  test("keeps zero rolling resistance and reports a rejected coefficient once", (): void => {
    const source = modelSource({
      fixedParts: ["a"], solids: { a: [ball("a", "felt")] }, masses: { a: 1 },
      outcome: { rolling: 0 },
    });
    const zero = AutoMovieKinematicsRigMaking.model(source);
    assert.equal(zero.value.materials?.[0]?.rolling, 0);
    const invalid = AutoMovieKinematicsRigMaking.model({ ...source, outcome: { rolling: -1 } });
    assert.deepEqual(AutoMovieKinematicsRigMaking.model(source), zero);
    assert.equal(invalid.success, false);
    assert.deepEqual(invalid.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
      ["range", ["outcome", "rolling"], -1],
    ]);
    assert.equal(invalid.value.materials?.[0]?.rolling, undefined);
  });

  test("state each measured pair once and leave what nobody measured unknown", (): void => {
    const materials = modelMaterials({
      outcome: null,
      yields: {},
      restitution: 0.4,
      substances: {
        felt: { id: "felt", friction: [pair("felt", 0.5), pair("slate", 0.7)] },
        slate: { id: "slate", friction: [pair("felt", 0.7), pair("ice", 0.05)] },
      },
    }, links, [], []);
    assert.deepEqual(materials, [
      { id: "felt", friction: 0.5, restitution: 0.4, pairs: [{ with: "slate", friction: 0.7 }] },
      { id: "slate", restitution: 0.4, pairs: [{ with: "ice", friction: 0.05 }] },
      { id: "tin", restitution: 0.4 },
    ]);
  });

  test("state the friction in motion where it is another one than at rest", (): void => {
    const [felt] = modelMaterials({
      outcome: null, restitution: null, yields: {},
      substances: { felt: { id: "felt", friction: [pair("ice", 0.2, 0.1), pair("felt", 0.7, 0.6), pair("slate", 0.4)] } },
    }, links, [], []);
    assert.deepEqual(felt, {
      id: "felt", friction: 0.7, sliding: 0.6, pairs: [{ with: "ice", friction: 0.2, sliding: 0.1 }, { with: "slate", friction: 0.4 }],
    });
  });

  test("say how a matter sounds when it is struck and when something slides over it", (): void => {
    const materials = modelMaterials({
      outcome: null, restitution: null, yields: {},
      substances: { slate: { id: "slate", acoustic: "stone", scraping: { power: -1.2, source: "test" } } },
    }, links, [], []);
    assert.deepEqual(materials, [{ id: "felt" }, { id: "slate", acoustic: "stone", scraping: -1.2 }, { id: "tin" }]);
  });

  test("a part's own pairs come first and reach no other part of the same material", (): void => {
    const source = ownSurface(modelSource({
      solids: { a: [ball("a", "felt")], b: [ball("b", "felt")] },
      substances: { felt: { id: "felt", friction: [pair("slate", 0.7), pair("ice", 0.05)] } },
      frictions: { a: [pair("slate", 0.9)] },
    }));
    assert.deepEqual([source.solids.a![0]!.material, source.solids.b![0]!.material], ["a#surface", "felt"]);
    assert.deepEqual(source.substances["a#surface"]!.friction, [pair("slate", 0.9), pair("ice", 0.05)]);
    assert.deepEqual(source.substances.felt!.friction, [pair("slate", 0.7), pair("ice", 0.05)]);
  });

  test("what another matter states against the material holds for a part with a surface of its own", (): void => {
    const source = ownSurface(modelSource({
      solids: { a: [ball("a", "felt")], b: [ball("b", "slate")] },
      substances: {
        felt: { id: "felt" },
        slate: { id: "slate", friction: [pair("felt", 0.7)] },
        tin: { id: "tin", friction: [pair("felt", 0.3)] },
      },
      frictions: { a: [pair("tin", 0.2)], b: [pair("ice", 0.05)] },
    }));
    assert.deepEqual(source.substances["a#surface"]!.friction, [pair("tin", 0.2), pair("slate", 0.7), pair("b#surface", 0.7)]);
    assert.deepEqual(source.substances["b#surface"]!.friction, [pair("ice", 0.05), pair("felt", 0.7)]);
  });

  test("a filled part gives way as its test measured it, and no other part of its material does", (): void => {
    const source = ownSurface(modelSource({
      solids: { pad: [ball("pad", "felt")], shell: [ball("shell", "felt")] },
      substances: { felt: { id: "felt", friction: [pair("slate", 0.7)] } },
      yields: { pad: {
        type: "squeeze", area: 0.03, readings: [{ load: 50, depth: 0.01 }, { load: 200, depth: 0.03 }], greatest: 0.05, source: "test",
      } },
    }));
    const solids = [source.solids.pad![0]!, source.solids.shell![0]!];
    assert.deepEqual(modelMaterials(source, [{ id: "root", mass: null, solids }], [], []), [
      {
        id: "pad#surface", pairs: [{ with: "slate", friction: 0.7 }],
        pressed: { area: 0.03, rows: [{ force: 50, depth: 0.01 }, { force: 200, depth: 0.03 }], greatest: 0.05 },
      },
      { id: "felt", pairs: [{ with: "slate", friction: 0.7 }] },
    ]);
  });
});
