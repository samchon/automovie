import type { IAutoMovieEnvironmentObject, IAutoMovieEnvironmentWay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";

const DECK = { type: "reference", target: "model", id: "deck",
  location: { file: "environmentWay.test.ts", line: 1, column: 1 } } as const;
const REST = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

/** A deck of 4 m by 2 m that a hinge at its near end raises, between two grounds 4 m apart. */
function laid(
  ways: readonly IAutoMovieEnvironmentWay[], space?: IAutoMovieEnvironmentObject["space"], grounds?: readonly string[],
): { state: IEnvironmentState; faults: EnvironmentFault[] } {
  // The layout reads no more of a publication and its scene than this.
  const model = {
    publication: { key: "deck", model: { id: "deck", surfaces: {}, material: "wood" } },
    scene: { id: "deck", name: null, materials: [], affordances: [
      { id: "heel", extent: null, width: 1.6, depth: 0.5, frame: REST },
      { id: "toe", extent: null, width: 1.4, depth: 0.5, frame: { ...REST, translation: { x: 0, y: 0, z: 4 } } },
    ], parts: [{ id: "deck", name: null, material: null,
      attachedBone: null, transform: { ...REST, translation: { x: 0, y: -0.1, z: 2 } },
      geometry: { type: "primitive", shape: { type: "box", width: 2, height: 0.2, depth: 4 } } }] },
    fixed: [], solids: {},
    joints: [{ id: "hinge", parent: null, kind: "hinge", parts: ["deck"], rest: REST,
      axes: [{ channel: "travel", range: [-80, 0], unit: "deg", direction: { x: 1, y: 0, z: 0 } }] }],
  } as unknown as IEnvironmentInput.IModel;
  const models: IEnvironmentInput["models"] = { next: new Map() };
  pathNode(models, placedModelPath("bridge", DECK)).value = model;
  const ground = (id: string, z: number) => ({ type: "place", id, place: { offset: { x: -5, y: 0, z } }, content: {
    type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish: { color: "#889900" }, relief: { type: "plane" } } }) as const;
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout({ scope: [], models, source: { type: "environment", id: "yard", entries: [
    ground("near", -10), ground("far", 4),
    { type: "place", id: "bridge", content: { type: "object", model: DECK, ways, ...(space && { space }), ...(grounds && { grounds }) } },
  ] } }, digestTestContent, (fault) => { faults.push(fault); });
  return { state, faults };
}

const OVER: IAutoMovieEnvironmentWay = { id: "over", from: ["near"], to: ["far"], width: 1.8,
  points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }], joints: ["hinge"] };

describe("environmentWay", () => {
  it("joins two grounds over a model whose joint opens the way", () => {
    const { state, faults } = laid([OVER]);
    assert.deepEqual(faults, []);
    const key = "yard/bridge/over";
    assert.deepEqual(state.portals.map(({ id, spaceId, width, height, frame }) => [id, spaceId, width, height, frame.position.z]),
      [[key + "/from", "yard/near", 1.8, null, 0], [key + "/to", "yard/far", 1.8, null, 4]]);
    assert.deepEqual(state.links.map(({ from, to, length, fixtureId }) => [from, to, length, fixtureId]),
      [[key + "/from", key + "/to", 4, key], [key + "/to", key + "/from", 4, key]]);
    const fixture = state.fixtures.next.get("bridge")!.next.get("over")!.value!;
    assert.deepEqual([fixture.id, fixture.entryId, fixture.jointIds, fixture.stops], [key, "yard/bridge", ["hinge"], null]);
    // A model without a space of its own still gives the way one.
    assert.equal(state.links[0]!.sections[0]!.spaceId, "yard/bridge");
    assert.ok(state.layout.spaces.some(({ id }) => id === "yard/bridge"));
  });

  it("leaves a way open that names no joint, and follows its one direction and its slopes", () => {
    const { joints: _, ...open } = OVER;
    const { state, faults } = laid([{ ...open, direction: "to-from", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 3, z: 5 }] }],
      { id: "top", surfaces: [], walkable: [] });
    assert.deepEqual(faults, []);
    assert.deepEqual(state.links.map(({ from, length, fixtureId }) => [from, length, fixtureId]), [["yard/bridge/over/to", 6, null]]);
    assert.deepEqual(state.links[0]!.sections.map(({ kind, spaceId }) => [kind, spaceId]),
      [["grade", "yard/bridge/top"], ["level", "yard/bridge/top"]]);
    assert.equal(state.fixtures.next.size, 0);
  });

  it("takes its points from the sites of the model, and its width from the narrowest of them", () => {
    const at = (id: string, ...rest: (string | number)[]) => ["entries", "bridge", "content", "ways", id, ...rest];
    const { width: _, ...named } = OVER;
    const { state, faults } = laid([
      { ...named, points: ["heel", "toe"] },
      // A joint has a place and no area.
      { ...named, id: "bare", points: ["hinge", { x: 0, y: 0, z: 4 }] },
      { ...named, id: "lost", points: ["heel", "nose", { x: 0, y: 0, z: 4 }] },
    ]);
    assert.deepEqual(faults.map(({ segments }) => segments), [at("bare", "width"), at("lost", "points", 1)]);
    assert.deepEqual(state.links.map(({ connectorId, length }) => [connectorId, length]),
      ["over", "over", "lost", "lost"].map((id) => ["yard/bridge/" + id, 4]));
    // What a way leads over bears who walks it, once for each site.
    assert.deepEqual(state.patches.filter(({ support }) => support.entryId === "yard/bridge").map(({ support }) => support.surfaceId),
      ["yard/bridge/heel", "yard/bridge/toe"]);
    for (const [i, width] of [1.4, 1.4, 1.6, 1.6].entries())
      assert.ok(Math.abs(state.portals[i]!.width - width) <= 1e-12, String(state.portals[i]!.width));
  });

  it("lays the sites that the object names as ground, and tells which it cannot", () => {
    const { state, faults } = laid([OVER], undefined, ["heel", "toe", "heel", "hinge"]);
    assert.deepEqual(faults.map(({ segments }) => segments),
      [2, 3].map((i) => ["entries", "bridge", "content", "grounds", i]));
    const own = state.patches.filter(({ support }) => support.entryId === "yard/bridge");
    assert.deepEqual(own.map(({ support, walkable, depth }) => [support.surfaceId, support.spaceId, walkable, depth]),
      ["heel", "toe"].map((name) => ["yard/bridge/" + name, "yard/bridge", true, 0]));
    assert.deepEqual(own[1]!.support.boundary.map(({ x, y, z }) => [x, y + 0, z]),
      [[-0.7, 0, 3.75], [0.7, 0, 3.75], [0.7, 0, 4.25], [-0.7, 0, 4.25]]);
  });

  it("tells what of a way it cannot follow, and leaves out only the way that goes nowhere", () => {
    const at = (id: string, ...rest: (string | number)[]) => ["entries", "bridge", "content", "ways", id, ...rest];
    const { state, faults } = laid([
      { ...OVER, joints: ["hinge", "latch"], height: -1, to: ["moon"] },
      { ...OVER, id: "thin", width: 0 },
      { ...OVER, id: "still", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }] },
      OVER,
    ]);
    assert.deepEqual(faults.map(({ segments }) => segments),
      [at("over", "height"), at("over", "joints", 1), at("over", "to"), at("thin", "width"), at("still", "points"), at("over")]);
    assert.equal(state.links.length, 2);
    // What leads to no known place ends in the space of the model.
    assert.equal(state.portals[1]!.spaceId, "yard/bridge");
  });
});
