import type { IAutoMovieModelFriction, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IRigFinding } from "./IRigFinding";
import { modelMaterials } from "./modelMaterials";
import { ownSurface } from "./ownSurface";

const pair = (against: string, rest: number, kinetic: number = rest): IAutoMovieModelFriction =>
  ({ against, static: rest, kinetic, source: "test" });
const ball = (id: string, material: string) => ({
  kind: "sphere", id, material, radius: 1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const);
const links: readonly IAutoMovieRigLink[] = [{ id: "root", mass: null, solids: [ball("a", "felt"), ball("b", "slate"), ball("c", "tin")] }];

describe("The materials of a model", (): void => {
  test("state each measured pair once and leave what nobody measured unknown", (): void => {
    const report: IRigFinding[] = [];
    const materials = modelMaterials({
      outcome: null,
      yields: {},
      restitution: 0.4,
      substances: {
        felt: { id: "felt", friction: [pair("felt", 0.5), pair("slate", 0.7)] },
        slate: { id: "slate", friction: [pair("felt", 0.7), pair("ice", 0.05)] },
      },
    }, links, [], [], report);
    assert.deepEqual(materials, [
      { id: "felt", friction: 0.5, restitution: 0.4, pairs: [{ with: "slate", friction: 0.7 }] },
      { id: "slate", restitution: 0.4, pairs: [{ with: "ice", friction: 0.05 }] },
      { id: "tin", restitution: 0.4 },
    ]);
    assert.deepEqual(report, []);
  });

  test("name in one warning all pairs that hold less in motion", (): void => {
    const report: IRigFinding[] = [];
    modelMaterials({
      outcome: null, restitution: null, yields: {},
      substances: { felt: { id: "felt", friction: [pair("ice", 0.2, 0.1), pair("slate", 0.7, 0.6)] } },
    }, links, [], [], report);
    assert.deepEqual(report.map(({ severity, value }) => [severity, value]), [["warning", "felt on ice, felt on slate"]]);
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

  test("a filled part gives way as its test measured it, and no other part of its material does", (): void => {
    const source = ownSurface(modelSource({
      solids: { pad: [ball("pad", "felt")], shell: [ball("shell", "felt")] },
      substances: { felt: { id: "felt", friction: [pair("slate", 0.7)] } },
      yields: { pad: {
        type: "squeeze", area: 0.03, readings: [{ load: 50, depth: 0.01 }, { load: 200, depth: 0.03 }], greatest: 0.05, source: "test",
      } },
    }));
    const solids = [source.solids.pad![0]!, source.solids.shell![0]!];
    assert.deepEqual(modelMaterials(source, [{ id: "root", mass: null, solids }], [], [], []), [
      {
        id: "pad#surface", pairs: [{ with: "slate", friction: 0.7 }],
        pressed: { area: 0.03, rows: [{ force: 50, depth: 0.01 }, { force: 200, depth: 0.03 }], greatest: 0.05 },
      },
      { id: "felt", pairs: [{ with: "slate", friction: 0.7 }] },
    ]);
  });
});
