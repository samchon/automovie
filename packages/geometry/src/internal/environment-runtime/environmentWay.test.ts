import type {
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentWay,
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";
import { planLinkRoute } from "./planLinkRoute";

const DECK = { type: "reference", target: "model", id: "deck" } as const;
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
    fixed: [], laws: [], solids: {},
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

  it("passes a link only by a manner that the body has", () => {
    const rungSites = [0, 1, 2, 3, 4].map((index) => ({
      id: `rung${index}`,
      extent: null,
      width: 0.45,
      depth: 0.08,
      frame: { ...REST, translation: { x: 0, y: index * 0.3, z: 0 } },
    }));
    const ladderModel = {
      publication: { key: "ladder", model: { id: "ladder", surfaces: {}, material: "wood" } },
      scene: {
        id: "ladder",
        name: null,
        materials: [],
        affordances: rungSites,
        parts: [{
          id: "rails",
          name: null,
          material: null,
          attachedBone: null,
          transform: { ...REST, translation: { x: 0, y: 0.6, z: 0 } },
          geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 1.2, depth: 0.1 } },
        }],
      },
      fixed: [],
      laws: [],
      solids: {},
      joints: [],
    } as unknown as IEnvironmentInput.IModel;
    const LADDER_REF = { type: "reference", target: "model", id: "ladder" } as const;
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("ladder", LADDER_REF)).value = ladderModel;

    const faults: EnvironmentFault[] = [];
    const state = environmentLayout({
      scope: [],
      models,
      source: {
        type: "environment",
        id: "hall",
        entries: [
          {
            type: "place",
            id: "low",
            place: { offset: { x: -5, y: 0, z: -5 } },
            content: { type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish: { color: "#889900" }, relief: { type: "plane" } },
          },
          {
            type: "place",
            id: "high",
            place: { offset: { x: -5, y: 1.2, z: 5 } },
            content: { type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish: { color: "#889900" }, relief: { type: "plane" } },
          },
          {
            type: "place",
            id: "ladder",
            content: {
              type: "object",
              model: LADDER_REF,
              ways: [{
                id: "up",
                from: ["low"],
                to: ["high"],
                width: 0.5,
                points: ["rung0", "rung1", "rung2", "rung3", "rung4"],
              }],
            },
          },
        ],
      },
    }, digestTestContent, (fault) => { faults.push(fault); });
    assert.deepEqual(faults, []);

    // Verify environmentWay emitted part-site references on the ladder sections.
    const ladderLinks: IAutoMovieEnvironmentRouteGraph.ILink[] = state.links.map((link) => ({
      ...link,
      sections: link.sections.map((section) => ({ ...section, support: "holds" as const })),
    }));
    assert.ok(ladderLinks[0]!.sections.every((section) => (section.sites?.length ?? 0) === 2));

    const adultBody: IAutoMovieRoutePlan.IBody = {
      shapes: [{
        id: "torso",
        kind: "box",
        material: "body",
        transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        halfExtents: { x: 0.2, y: 0.85, z: 0.15 },
      }],
      contacts: [{ x: 0, z: 0 }],
      turning: { radius: 0, courses: [0] },
      slope: 0.5,
      step: 0.25,
      gap: 0.2,
      manners: [
        { id: "rung-ascend", support: "holds", maxHoldReach: 0.5, minHeadroom: 1.7 },
        { id: "crawl-low", support: "floor", minHeadroom: 1.0 },
        { id: "wade-channel", support: "fluid", maxDepth: 0.8, minHeadroom: 1.5 },
      ],
    };
    const cartBody: IAutoMovieRoutePlan.IBody = {
      shapes: [{
        id: "chassis",
        kind: "box",
        material: "cart",
        transform: { position: { x: 0, y: 0.45, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        halfExtents: { x: 0.22, y: 0.45, z: 0.35 },
      }],
      contacts: [{ x: 0, z: 0 }],
      turning: { radius: 0, courses: [0] },
      slope: 0.3,
      step: 0.05,
      gap: 0.05,
    };

    const ladderGraph: IAutoMovieEnvironmentRouteGraph = {
      portals: state.portals,
      links: ladderLinks,
    };

    // 1. Adult with 0.5 m hold reach passes 0.3 m rungs; cart fails naming missing holds manner.
    const adultClimb = AutoMovieGeometryEnvironment.planLinkRoute({
      graph: ladderGraph,
      from: "hall/low",
      to: "hall/high",
      body: adultBody,
    });
    assert.equal(adultClimb.success, true);
    assert.equal(adultClimb.value.pieces.length, 1);
    assert.equal(adultClimb.value.pieces[0]!.manner, "rung-ascend");
    assert.equal(adultClimb.value.pieces[0]!.support, "holds");
    assert.ok(Math.abs(adultClimb.value.length - 1.2) <= 1e-12);

    // Rolling ladder moves by +2.5 m along X; site lookup carries its holds with the moved part.
    const rolled = planLinkRoute({
      graph: ladderGraph,
      from: "hall/low",
      to: "hall/high",
      body: adultBody,
      resolveSite: ({ thing, site }) => {
        if (thing[0] !== "ladder") return null;
        const found = rungSites.find((entry) => entry.id === site);
        if (!found) return null;
        return {
          x: found.frame.translation.x + 2.5,
          y: found.frame.translation.y,
          z: found.frame.translation.z,
        };
      },
    });
    assert.equal(rolled.success, true);
    assert.equal(rolled.value.pieces[0]!.holds?.length, 5);
    assert.ok(rolled.value.pieces[0]!.holds!.every((pt) => Math.abs(pt.x - 2.5) <= 1e-12));

    const cartAtLadder = planLinkRoute({
      graph: ladderGraph,
      from: "hall/low",
      to: "hall/high",
      body: cartBody,
    });
    assert.equal(cartAtLadder.success, false);
    assert.equal(cartAtLadder.errors[0]!.kind, "missing-manner");
    assert.equal(cartAtLadder.errors[0]!.support, "holds");

    // 2. Crawl body needing 1.0 m headroom at a 0.66 m door is stopped, reporting both heights.
    const lowDoorPortals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [
      { id: "p/a", spaceId: "roomA", kind: "opening", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, width: 0.9, height: 0.66 },
      { id: "p/b", spaceId: "roomB", kind: "opening", frame: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, width: 0.9, height: 0.66 },
    ];
    const lowDoorGraph: IAutoMovieEnvironmentRouteGraph = {
      portals: lowDoorPortals,
      links: [{
        connectorId: "crawl-door",
        from: "p/a",
        to: "p/b",
        length: 1,
        fixtureId: null,
        sections: [{
          kind: "level",
          points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
          spaceId: "roomA",
          surfaceId: null,
          width: 0.9,
          height: 0.66,
          availableStart: null,
          support: "floor",
        }],
      }],
    };
    const lowDoorStop = planLinkRoute({
      graph: lowDoorGraph,
      from: "roomA",
      to: "roomB",
      body: adultBody,
    });
    assert.equal(lowDoorStop.success, false);
    assert.equal(lowDoorStop.errors[0]!.kind, "headroom");
    assert.equal(lowDoorStop.errors[0]!.measured, 0.66);
    assert.equal(lowDoorStop.errors[0]!.bound, 1.0);

    // 3. Stair (6 m, floor) and shorter ladder (1.2 m, holds) + drowned corridor (fluid):
    // walking-only body takes the stair and opens 0 non-floor links at N and 2N non-floor links.
    const stairPortals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [
      ...state.portals,
      { id: "hall/stair/from", spaceId: "hall/low", kind: "stair", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, width: 1.2, height: 2.4 },
      { id: "hall/stair/to", spaceId: "hall/high", kind: "stair", frame: { position: { x: 0, y: 1.2, z: 5.88 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, width: 1.2, height: 2.4 },
    ];
    const stairLink: IAutoMovieEnvironmentRouteGraph.ILink = {
      connectorId: "hall/stair",
      from: "hall/stair/from",
      to: "hall/stair/to",
      length: 6,
      fixtureId: null,
      sections: [{
        kind: "tread",
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1.2, z: 5.88 }],
        spaceId: "hall/low",
        surfaceId: "hall/stair/run",
        width: 1.2,
        height: 2.4,
        availableStart: null,
      }],
    };
    const buildNonFloor = (count: number): IAutoMovieEnvironmentRouteGraph.ILink[] =>
      Array.from({ length: count }, (_, idx) => ({
        connectorId: `alt/nonfloor/${idx}`,
        from: state.portals[0]!.id,
        to: state.portals[1]!.id,
        length: 1.2 + idx * 0.01,
        fixtureId: null,
        sections: [{
          kind: "grade" as const,
          points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1.2, z: 0 }] as readonly [IAutoMovieVector3, IAutoMovieVector3],
          spaceId: "hall/low",
          surfaceId: null,
          width: 0.9,
          height: 2.0,
          availableStart: null,
          support: idx % 2 === 0 ? ("holds" as const) : ("fluid" as const),
        }],
      }));

    for (const nonFloorCount of [10, 20]) {
      let openedNonFloor: number = 0;
      const walkOnly = planLinkRoute({
        graph: {
          portals: stairPortals,
          links: [stairLink, ...ladderLinks, ...buildNonFloor(nonFloorCount)],
        },
        from: "hall/low",
        to: "hall/high",
        body: cartBody,
        onLinkOpened: (link) => {
          if (link.sections.some((section) => (section.support ?? "floor") !== "floor"))
            ++openedNonFloor;
        },
      });
      assert.equal(walkOnly.success, true);
      assert.equal(walkOnly.value.pieces.length, 1);
      assert.equal(walkOnly.value.pieces[0]!.connectorId, "hall/stair");
      assert.equal(walkOnly.value.pieces[0]!.manner, undefined);
      assert.equal(openedNonFloor, 0);
    }

    // 4. Drowned corridor (fluid support): adult passes when depth <= 0.8 m and stops at 1.1 m.
    const fluidGraph: IAutoMovieEnvironmentRouteGraph = {
      portals: lowDoorPortals,
      links: [{
        connectorId: "drowned-corridor",
        from: "p/a",
        to: "p/b",
        length: 4,
        fixtureId: null,
        sections: [{
          kind: "level",
          points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }],
          spaceId: "roomA",
          surfaceId: null,
          width: 1.4,
          height: 2.2,
          availableStart: null,
          support: "fluid",
        }],
      }],
    };
    const shallow = planLinkRoute({
      graph: fluidGraph,
      from: "roomA",
      to: "roomB",
      body: adultBody,
      fluidDepth: () => 0.6,
    });
    assert.equal(shallow.success, true);
    assert.equal(shallow.value.pieces[0]!.manner, "wade-channel");

    const deep = planLinkRoute({
      graph: fluidGraph,
      from: "roomA",
      to: "roomB",
      body: adultBody,
      fluidDepth: () => 1.1,
    });
    assert.equal(deep.success, false);
    assert.equal(deep.errors[0]!.kind, "depth");
    assert.equal(deep.errors[0]!.measured, 1.1);
    assert.equal(deep.errors[0]!.bound, 0.8);
  });
});
