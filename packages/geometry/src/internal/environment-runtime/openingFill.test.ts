import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMoviePartSpace,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { pathNode } from "../path-tree/pathNode";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { digestTestContent } from "../test/model/digestTestContent";
import { saloonSpace } from "../test/part-model/saloonSpace";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IHostMatter } from "./IHostMatter";
import { carrierEdge } from "./carrierEdge";
import { cutHostOpening } from "./cutHostOpening";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { measureSlabCuts } from "./measureSlabCuts";
import { openingFill } from "./openingFill";
import { placedModelPath } from "./placedModelPath";
import { prepareModelBoxes } from "./prepareModelBoxes";

const DOOR = { type: "reference", target: "model", id: "door" } as const;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function box(id: string, size: readonly [number, number, number], at: readonly [number, number, number]): IAutoMovieModelPart {
  return { id, name: null, material: null, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: size[0], height: size[1], depth: size[2] } },
    transform: { translation: { x: at[0], y: at[1], z: at[2] }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } } };
}

/**
 * A door of 0.9 m by 2 m and 40 mm in a frame of 0.1 m. It is hinged at the right on
 * the edge of its front face, and a bar stands 0.1 m off that face.
 */
function door(clear: { width: number; at: number }, kind: "hinge" | "slider" = "hinge"): IEnvironmentInput.IModel {
  const parts: IAutoMovieModelPart[] = [
    box("left", [0.1, 2, 0.2], [-0.5, 1, 0]), box("right", [0.1, 2, 0.2], [0.5, 1, 0]), box("head", [1.1, 0.1, 0.2], [0, 2.05, 0]),
    box("panel", [0.9, 2, 0.04], [0, 1, 0]), box("bar", [0.03, 0.4, 0.1], [-0.35, 1, 0.07]),
  ];
  const joint: IAutoMovieModelProducts.IJoint = { id: "leaf", parent: null, kind, parts: ["panel", "bar"],
    rest: { translation: { x: 0.45, y: 1, z: 0.02 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
    axes: [{ channel: "travel", range: kind === "hinge" ? [0, 180] : [0, 0.9], unit: kind === "hinge" ? "deg" : "m",
      direction: kind === "hinge" ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 } }] };
  const affordances = [{ id: "way", extent: null, width: clear.width, height: 2,
    frame: { translation: { x: clear.at, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } } }];
  // The layout reads no more of a publication and its scene than this.
  return { publication: { key: "door", model: { id: "door", surfaces: {}, material: "wood" } },
    scene: { id: "door", name: null, parts, materials: [], affordances }, fixed: [], joints: [joint], laws: [], solids: {} } as unknown as IEnvironmentInput.IModel;
}

/** A layout that places one model and may tell nothing. */
const placing = (model: IEnvironmentInput.IModel): IEnvironmentBuilder =>
  ({ ...prepareModelBoxes(), lookup: () => model, report: (fault: Error) => assert.fail(fault) }) as unknown as IEnvironmentBuilder;

function fill(model: IEnvironmentInput.IModel, leaf: number): ReturnType<typeof openingFill> {
  return openingFill(placing(model),"house", { type: "model", model: DOOR, aperture: "way", joints: ["leaf"], values: { leaf } }, []);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

describe("openingFill", () => {
  const whole = { width: 0.9, at: 0 };

  it("takes the thickness of an open leaf from the width, and not the bar on its face", () => {
    // Opened by 90 degrees the leaf stands along the wall's depth, from 0.41 to 0.45 m.
    const { clear, passage } = fill(door(whole), 90);
    near(clear!.x, 0.9);
    near(passage!.x, 0.86);
    near(passage!.z, -0.02);
    // Half the thickness stands in this one, so the middle plane of the leaf alone would not show it.
    near(fill(door({ width: 0.87, at: -0.015 }), 90).passage!.x, 0.86);
  });

  it("passes whole a width that the model states to the face of its leaf", () => {
    const { clear, passage } = fill(door({ width: 0.86, at: -0.02 }), 90);
    assert.equal(passage, clear);
    // Turned back against the wall, the leaf covers nothing at all.
    const back = fill(door(whole), 180);
    assert.equal(back.passage, back.clear);
  });

  it("folds a leaf on the leaf that it hangs from, and carries a handle that nothing names", () => {
    const identity = { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } };
    const turn = (id: string, parent: string | null, x: number, z: number, parts: string[]): IAutoMovieModelProducts.IJoint =>
      ({ id, parent, kind: "hinge", parts, rest: { ...identity, translation: { x, y: parent ? 0 : 1, z } },
        axes: [{ channel: "travel", range: [-180, 180], unit: "deg", direction: { x: 0, y: 1, z: 0 } }] });
    const plain = door(whole);
    const model = { ...plain, scene: { ...plain.scene, parts: [...plain.scene.parts.filter(({ id }) => id !== "panel" && id !== "bar"),
      box("near", [0.45, 2, 0.04], [0.225, 1, 0]), box("far", [0.45, 2, 0.04], [-0.225, 1, 0]), box("lever", [0.1, 0.02, 0.02], [0.1, 1, 0.05])] },
    joints: [turn("a", null, 0.45, 0.02, ["near"]), turn("b", "a", -0.45, 0, ["far"]), turn("grip", "a", -0.35, 0.01, ["lever"])] };
    const builder = placing(model);
    const filled = openingFill(builder, "house", { type: "model", model: DOOR, aperture: "way", joints: ["a", "b"], values: { a: 90, b: -180 } }, []);
    assert.deepEqual(filled.leaves.map(({ id, carrier }) => [id, carrier]), [["a", null], ["b", "a"]]);
    // The near leaf reaches with its lever from 0.02 m behind its middle to 0.06 m before it.
    near(filled.leaves[0]!.origin.z, 0.02);
    // The near leaf stands from 0.41 to 0.45 m, and the far one lies back on its face beside the way.
    near(filled.passage!.x, 0.86);
    const shut = openingFill(builder, "house", { type: "model", model: DOOR, aperture: "way", joints: ["a", "b"], values: { a: 0, b: 0 } }, []);
    assert.equal(shut.passage, null);
  });

  it("reads each joint of a folding screen once, however many leaves hang from each other", () => {
    const screen = (count: number) => {
      let rests: number = 0;
      const plain = door(whole);
      const width: number = 0.9 / count;
      const leaves = Array.from({ length: count }, (_, i) => "leaf" + i);
      const joints = leaves.map((id, i) => ({ id, parent: i ? leaves[i - 1]! : null, kind: "hinge", parts: [id],
        get rest() { ++rests; return { translation: { x: i ? -width : 0.45, y: i ? 0 : 1, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } }; },
        axes: [{ channel: "travel", range: [-180, 180], unit: "deg", direction: { x: 0, y: 1, z: 0 } }] }) as IAutoMovieModelProducts.IJoint);
      const parts = leaves.map((id, i) => box(id, [width, 2, 0.02], [0.45 - (i + 0.5) * width, 1, 0]));
      const model = { ...plain, scene: { ...plain.scene, parts }, joints };
      // The first leaf turns by a quarter and each next one back on it.
      const values = Object.fromEntries(leaves.map((id, i) => [id, i ? 180 : 90]));
      const filled = openingFill(placing(model), "house", { type: "model", model: DOOR, aperture: "way", joints: leaves, values }, []);
      assert.deepEqual(filled.leaves.map(({ carrier }) => carrier), [null, ...leaves.slice(0, -1)]);
      for (const [i, { origin, pivot }] of filled.leaves.entries()) {
        near(origin.x, 0.45 - (i + 1) * width);
        near(pivot!.x, width);
      }
      // Folded together, the screen is as thick as one leaf in the way.
      near(filled.passage!.x, 0.9 - 0.01);
      return rests;
    };
    assert.deepEqual([4, 8, 16].map(screen), [4, 8, 16]);
  });

  it("measures a leaf without a part of its own by those of the leaves that hang from it", () => {
    const plain = door(whole);
    const [leaf] = plain.joints;
    const joints = [{ ...leaf!, id: "carrier", parts: [] }, { ...leaf!, parent: "carrier",
      rest: { ...leaf!.rest, translation: { x: 0, y: 0, z: 0 } } }] as unknown as IEnvironmentInput.IModel["joints"];
    const told: string[] = [];
    const swing = (names: readonly string[], model: IEnvironmentInput.IModel) => openingFill(
      { ...placing(model), report: (fault: Error) => { told.push(fault.message); } } as unknown as IEnvironmentBuilder,
      "house", { type: "model", model: DOOR, aperture: "way", joints: [...names], values: {} }, []).leaves;
    const [carrier, carried] = swing(["carrier", "leaf"], { ...plain, joints });
    assert.deepEqual([carrier!.width, carrier!.origin], [carried!.width, carried!.origin]);
    assert.deepEqual(told, []);
    // One that carries nothing at all moves no part.
    assert.equal(swing(["carrier"], { ...plain, joints: [joints[0]!] }).length, 0);
    assert.deepEqual(told, ["Panel carrier moves no part"]);
  });

  it("leaves beside a leaf half open what its corners do not reach", () => {
    const turn: number = Math.PI / 3;
    near(fill(door(whole), 60).passage!.x, 0.9 - (0.9 * Math.cos(turn) + 0.04 * Math.sin(turn)));
    near(fill(door(whole, "slider"), 0.3).passage!.x, 0.3);
  });

  it("has no way through a shut door, nor through the gap beside its leaf", () => {
    assert.equal(fill(door(whole), 0).passage, null);
    assert.equal(fill(door({ width: 0.94, at: 0 }), 0).passage, null);
    // By 2 degrees the back corner still covers the edge of the leaf at rest.
    assert.equal(fill(door(whole), 2).passage, null);
  });

  it("gives the building the width that the leaf leaves, and the opening its own", () => {
    const build = (leaf: number) => {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("house", DOOR)).value = door(whole);
      return environmentLayout({ scope: [], models, source: { type: "environment", id: "yard", entries: [{ type: "place", id: "house",
        content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" }, levels: [{ id: "low", height: 2.8,
          rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
            { id: "den", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } }],
          openings: [{ id: "door", kind: "door", wall: { from: "hall", to: "den" },
            fill: { type: "model", model: DOOR, aperture: "way", joints: ["leaf"], values: { leaf } } }] }] } }] } },
        digestTestContent, (fault) => assert.fail(fault));
    };
    const open = build(90);
    assert.deepEqual(open.layers[0]!.connectors,
      [{ id: "low/door", kind: "passage", spaces: ["low/hall", "low/den"], elements: ["low/door"] }]);
    assert.equal(open.links[0]!.connectorId, "yard/house/low/door");
    const section = open.links[0]!.sections[0]!;
    // Through the middle of the opening, 0.41 m are free on the side of the leaf.
    near(section.width, 0.82);
    assert.equal(section.surfaceId, "yard/house/low/door/threshold");
    near(open.portals[0]!.width, 0.9);
    const threshold = open.patches.find(({ support }) => support.surfaceId === section.surfaceId)!.support.boundary;
    near(Math.max(...threshold.map(({ z }) => z)) - Math.min(...threshold.map(({ z }) => z)), 0.86);
    // A third open, the leaf stands across the middle: a way beside it, and none along the link.
    const ajar = build(60);
    assert.equal(ajar.layers[0]!.connectors.length, 1);
    assert.equal(ajar.links[0]!.sections[0]!.surfaceId, null);
    assert.equal(build(0).layers[0]!.connectors.length, 0);
  });

  it("measures a door without a frame from its leaves, and one that draws nothing from its aperture", () => {
    const way = { width: 0.9, at: 0 };
    const plain = door(way);
    const hinge = (id: string, x: number): IAutoMovieModelProducts.IJoint => ({ id, parent: null, kind: "hinge", parts: [id + "Leaf"],
      rest: { translation: { x, y: 1, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
      axes: [{ channel: "travel", range: [-90, 90], unit: "deg", direction: { x: 0, y: 1, z: 0 } }] });
    const parts = [box("leftLeaf", [0.45, 1.2, 0.04], [-0.225, 1, 0]), box("rightLeaf", [0.45, 1.2, 0.04], [0.225, 1, 0])];
    const saloon = { ...plain, scene: { ...plain.scene, parts }, joints: [hinge("left", -0.45), hinge("right", 0.45)] };
    const swing = (left: number, right: number) =>
      openingFill(placing(saloon), "house", { type: "model", model: DOOR, aperture: "way", joints: ["left", "right"], values: { left, right } }, []);
    const shut = swing(0, 0);
    near(shut.width, 0.9);
    near(shut.height, 1.2);
    assert.equal(shut.passage, null);
    // Each leaf turns about its middle plane, so half of its 40 mm stands in the way.
    near(swing(90, -90).passage!.x, 0.86);

    const empty = { ...plain, scene: { ...plain.scene, parts: [] }, joints: [] };
    const hole = openingFill(placing(empty),"house", { type: "model", model: DOOR, aperture: "way" }, []);
    near(hole.width, 0.9);
    near(hole.height, 2);
    assert.equal(hole.passage, hole.clear);
  });

  it("resolves an opening without a fixed visible frame", () => {
    const plan = saloonSpace("plan");
    const complex: IAutoMoviePartSpace = {
      type: "space",
      id: "complex",
      places: [],
      children: [
        { name: "west", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, space: plan },
        { name: "east", frame: { xyz: [12, 0, 0], xyzw: [0, 0, 0, 1] }, space: plan },
      ],
    };
    const resolved = AutoMovieGeometryModel.resolvePartSpace({ space: complex });
    assert.ok(resolved.success);
    const at = (name: string) => [name, "wing", "ground", "saloon"];
    const west = resolved.value.openingsByPath[JSON.stringify(at("west"))]!;
    const east = resolved.value.openingsByPath[JSON.stringify(at("east"))]!;
    for (const [name, { endpoints }] of [["west", west], ["east", east]] as const)
      assert.deepEqual(endpoints, [[name, "wing", "ground", "hall"], [name, "wing", "ground", "bar"]]);

    const areas = (...input: Parameters<typeof AutoMovieGeometryModel.evaluatePartOpeningPassage>): readonly number[] => {
      const free = AutoMovieGeometryModel.evaluatePartOpeningPassage(...input);
      assert.ok(free.success);
      return free.value.map((ring) => measurePlanarArea(ring.map(([x, y]) => ({ x, y }))));
    };
    const total = (rows: readonly number[]): number => rows.reduce((sum, area) => sum + area, 0);

    // About +Y a positive turn takes the left leaf's tip to -Z, into the hall, and a negative one to +Z.
    const reader = AutoMovieGeometryModel.preparePart(west.compiled, { ports: ["leftTip"], controls: ["left"] });
    assert.ok(reader.success);
    for (const [left, z] of [[90, -0.45], [-90, 0.45]] as const) {
      const pose = reader.value.pose({ left });
      assert.ok(pose.success);
      near(pose.value.ports.leftTip!.xyz[2], z);
    }

    // The left leaf of one opening swings. What it leaves is as wide as its shadow is short.
    const turn: number = Math.PI / 4;
    near(total(areas(west, { left: 45 })), (0.45 - 0.45 * Math.cos(turn) - 0.02 * Math.sin(turn)) * 1.2);
    near(total(areas(west, { left: 90 })), 0.43 * 1.2);
    // The other copy stands still, and a spring that returns each leaf to its home shuts the first.
    assert.deepEqual(areas(east, {}), []);
    const home = Object.fromEntries(west.controls.map((control) => [control.name, control.home]));
    assert.deepEqual(home, { left: 0, right: 0 });
    assert.deepEqual(areas(west, home), []);

    // A box carried through the open way leaves a ring about it, and a crate as large as the way none.
    const carried = (x: number, y: number): IAutoMoviePhysicalShape => ({ id: "carried", kind: "box", material: "wood", halfExtents: { x, y, z: 0.15 },
      transform: { position: { ...west.worldFrame.translation, y: 1 }, rotation: west.worldFrame.rotation } });
    const open = { left: 90, right: -90 };
    const around = areas(west, open, [carried(0.15, 0.3)]);
    assert.deepEqual(around.map(Math.sign).sort(), [-1, 1]);
    near(total(around), 0.86 * 1.2 - 0.3 * 0.6);
    assert.deepEqual(areas(west, open, [carried(0.6, 1)]), []);

    // A staged body stands for the crate and the leaves of one copy, which keep their paths.
    const paths = [["west", "crate"], at("west")];
    const staged = AutoMovieGeometryModel.resolvePartSpace({ space: complex, replacedPaths: paths });
    assert.ok(staged.success);
    assert.deepEqual(staged.value.replacedPaths, paths);
    assert.deepEqual(staged.value.occurrences.map(({ path, activeStatic }) => [path, activeStatic]),
      [[["west", "crate"], false], [["east", "crate"], true]]);
    assert.deepEqual(staged.value.openings.map(({ path, replaced }) => [path, replaced]), [[at("west"), true], [at("east"), false]]);
    // One crate and two leaves of each copy, and then of one.
    assert.equal(resolved.value.staticParts.length, 6);
    assert.equal(staged.value.staticParts.length, 3);
  });

  it("reads a lying foot aperture site with stated height identically to an upright site and resolves control names", () => {
    const uprightDoor = door(whole);
    // Same door with a lying foot apertureSite (width + depth + height) and a frame deeper than the aperture.
    const footDoor = {
      ...uprightDoor,
      scene: {
        ...uprightDoor.scene,
        parts: [
          box("left", [0.1, 2, 1.4], [-0.5, 1, 0]),
          box("right", [0.1, 2, 1.4], [0.5, 1, 0]),
          box("head", [1.1, 0.1, 1.4], [0, 2.05, 0]),
          ...uprightDoor.scene.parts.slice(3),
        ],
        affordances: [{
          id: "way",
          extent: null,
          width: whole.width,
          depth: 0.25,
          height: 2,
          frame: { translation: { x: whole.at, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
        }],
      },
    } as unknown as IEnvironmentInput.IModel;

    const uprightResult = fill(uprightDoor, 90);
    const footResult = fill(footDoor, 90);
    assert.deepEqual(footResult.clear, uprightResult.clear);
    assert.deepEqual(footResult.passage, uprightResult.passage);
    near(footResult.width, uprightResult.width);
    near(footResult.height, uprightResult.height);

    // Foot area without `height` MUST still report "Missing or unmeasured aperture".
    const noHeightDoor = {
      ...footDoor,
      scene: {
        ...footDoor.scene,
        affordances: [{
          id: "way",
          extent: null,
          width: whole.width,
          depth: 0.25,
          frame: { translation: { x: whole.at, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
        }],
      },
    } as unknown as IEnvironmentInput.IModel;
    const missingFaults: string[] = [];
    const noHeightBuilder = {
      ...prepareModelBoxes(),
      lookup: () => noHeightDoor,
      report: (fault: Error) => { missingFaults.push(fault.message); },
    } as unknown as IEnvironmentBuilder;
    const noHeightResult = openingFill(
      noHeightBuilder,
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["leaf"], values: { leaf: 90 } },
      [],
    );
    assert.equal(noHeightResult.clear, null);
    assert.deepEqual(missingFaults, ["Missing or unmeasured aperture"]);

    // carrierEdge on a lying floor area preserves clear `site.height` and returns `null` when absent.
    const boxBounds = { min: { x: -0.6, y: 0, z: -0.6 }, max: { x: 0.6, y: 2.2, z: 0.6 } };
    const liftEdgeWithHeight = carrierEdge(footDoor, "way", boxBounds);
    assert.ok(liftEdgeWithHeight);
    near(liftEdgeWithHeight.height!, 2);
    const liftEdgeNoHeight = carrierEdge(noHeightDoor, "way", boxBounds);
    assert.ok(liftEdgeNoHeight);
    assert.equal(liftEdgeNoHeight.height, null);

    // Item 2: public / slot-mapped control name resolves to its underlying joint id; own joint id stays valid.
    const mappedControlDoor: IEnvironmentInput.IModel = {
      ...footDoor,
      joints: [{ ...footDoor.joints[0]!, id: "panel/pin" }],
      controls: { swing: "panel/pin" },
    };
    const byControl = openingFill(
      placing(mappedControlDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["swing"], values: { swing: 90 } },
      [],
    );
    const byJointId = openingFill(
      placing(mappedControlDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["panel/pin"], values: { "panel/pin": 90 } },
      [],
    );
    assert.deepEqual(byControl.clear, uprightResult.clear);
    assert.deepEqual(byControl.passage, uprightResult.passage);
    assert.deepEqual(byJointId.passage, uprightResult.passage);
    assert.equal(byControl.leaves[0]!.id, "panel/pin");

    // Public/mapped control `"open"` -> `"hinge"` MUST NOT be shadowed by a private joint also named `"open"`.
    const shadowedDoor: IEnvironmentInput.IModel = {
      ...footDoor,
      scene: {
        ...footDoor.scene,
        parts: [...footDoor.scene.parts, box("latch", [0.05, 0.05, 0.05], [0, 1, 0.08])],
      },
      joints: [
        { ...footDoor.joints[0]!, id: "open", parts: ["latch"] },
        { ...footDoor.joints[0]!, id: "hinge", parts: ["panel", "bar"] },
      ],
      controls: Object.assign(Object.create(null) as Record<string, string>, { open: "hinge" }),
    };
    const shadowed = openingFill(
      placing(shadowedDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["open"], values: { open: 90 } },
      [],
    );
    assert.equal(shadowed.leaves[0]!.id, "hinge");
    assert.deepEqual(shadowed.passage, uprightResult.passage);

    // Undeclared `fill.values.hinge` is reported AND must NOT be applied when only `"open"` was declared!
    const undeclaredFaults: string[] = [];
    const undeclaredBuilder = {
      ...prepareModelBoxes(),
      lookup: () => shadowedDoor,
      report: (fault: Error) => { undeclaredFaults.push(fault.message); },
    } as unknown as IEnvironmentBuilder;
    const undeclared = openingFill(
      undeclaredBuilder,
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["open"], values: { hinge: 90 } },
      [],
    );
    assert.deepEqual(undeclaredFaults, ["Duplicate or unknown panel drive"]);
    // Leaf stays at home (0 deg = shut, passage === null), NOT opened to 90 deg by undeclared `values.hinge`!
    assert.equal(undeclared.passage, null);

    // Valid drive value alongside an unrelated invalid value still applies the valid drive.
    const mixedFaults: string[] = [];
    const mixedBuilder = {
      ...prepareModelBoxes(),
      lookup: () => shadowedDoor,
      report: (fault: Error) => { mixedFaults.push(fault.message); },
    } as unknown as IEnvironmentBuilder;
    const mixed = openingFill(
      mixedBuilder,
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["open"], values: { open: 90, bogus: 45 } },
      [],
    );
    assert.deepEqual(mixedFaults, ["Duplicate or unknown panel drive"]);
    assert.deepEqual(mixed.passage, uprightResult.passage);

    // Alias collision: naming both `"open"` and `"hinge"` targeting the same joint reports duplicate drive.
    const aliasFaults: string[] = [];
    const aliasBuilder = {
      ...prepareModelBoxes(),
      lookup: () => shadowedDoor,
      report: (fault: Error) => { aliasFaults.push(fault.message); },
    } as unknown as IEnvironmentBuilder;
    openingFill(
      aliasBuilder,
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["open", "hinge"], values: { open: 90 } },
      [],
    );
    assert.deepEqual(aliasFaults, ["Duplicate or unknown panel drive"]);

    // Legal dictionary names (`__proto__`, `constructor`) preserved without prototype pollution.
    const specialControls = Object.create(null) as Record<string, string>;
    specialControls["__proto__"] = "panel/pin";
    specialControls["constructor"] = "panel/pin";
    const specialDoor: IEnvironmentInput.IModel = {
      ...mappedControlDoor,
      controls: specialControls,
    };
    const protoValues = Object.create(null) as Record<string, number>;
    protoValues["__proto__"] = 90;
    const byProto = openingFill(
      placing(specialDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["__proto__"], values: protoValues },
      [],
    );
    assert.deepEqual(byProto.passage, uprightResult.passage);
    const byCtor = openingFill(
      placing(specialDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["constructor"], values: { constructor: 90 } },
      [],
    );
    assert.deepEqual(byCtor.passage, uprightResult.passage);
  });

  it("resolves public control hinge -> drawn:hinge consistently across fill, carrier, couplings, and ways", () => {
    const baseDoor = door(whole);
    const drawnDoor: IEnvironmentInput.IModel = {
      ...baseDoor,
      scene: {
        ...baseDoor.scene,
        affordances: [
          ...baseDoor.scene.affordances!,
          {
            id: "deck",
            extent: null,
            width: 1.2,
            depth: 1.2,
            height: 2,
            frame: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          },
          {
            id: "end",
            extent: null,
            width: 1.2,
            depth: 1.2,
            height: 2,
            frame: { translation: { x: 0, y: 0, z: 1 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          },
        ],
      },
      joints: [{ ...baseDoor.joints[0]!, id: "drawn:hinge" }],
      controls: Object.assign(Object.create(null) as Record<string, string>, { hinge: "drawn:hinge" }),
    };

    // 1. Opening fill: stated value, no value (home = 0 -> shut), and value past travel (clamped at 180 -> clear).
    const stated = openingFill(
      placing(drawnDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["hinge"], values: { hinge: 90 } },
      [],
    );
    assert.equal(stated.leaves[0]!.id, "drawn:hinge");
    near(stated.passage!.x, 0.86);
    const noValue = openingFill(
      placing(drawnDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["hinge"] },
      [],
    );
    assert.equal(noValue.passage, null);
    const pastTravel = openingFill(
      placing(drawnDoor),
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["hinge"], values: { hinge: 270 } },
      [],
    );
    assert.equal(pastTravel.passage, pastTravel.clear);

    // 2. Carrier car fixture, coupling, and object way in one full environmentLayout!
    const models: IEnvironmentInput["models"] = { next: new Map() };
    for (const owner of ["hoist", "gateA", "gateB"]) {
      pathNode(models, placedModelPath(owner, DOOR)).value = drawnDoor;
    }
    const layoutFaults: { readonly segments: readonly (string | number)[]; readonly message: string; readonly feasible?: unknown }[] = [];
    const state = environmentLayout(
      {
        scope: [],
        models,
        source: {
          type: "environment",
          id: "hall",
          entries: [
            {
              type: "place",
              id: "gateA",
              place: { offset: { x: 0, y: 0, z: 0 } },
              content: {
                type: "object",
                model: DOOR,
                grounds: ["deck"],
                ways: [{
                  id: "pass",
                  from: ["gateA", "deck"],
                  to: ["gateA", "end"],
                  points: ["deck", "end"],
                  width: 0.9,
                  joints: ["hinge"],
                }],
              },
            },
            {
              type: "place",
              id: "gateB",
              place: { offset: { x: 4, y: 0, z: 0 } },
              content: { type: "object", model: DOOR },
            },
            {
              type: "place",
              id: "hoist",
              place: { offset: { x: 10, y: 0, z: 0 } },
              content: {
                type: "carrier",
                way: { direction: { x: 0, y: 1, z: 0 } },
                cars: [{ id: "cab", model: DOOR, rest: 0, joints: ["hinge"] }],
                stops: [{ id: "s0", at: 0, site: "end", gap: 0.2, landing: { depth: 1, thickness: 0.1, finish: { color: "#888888" } } }],
              },
            },
          ],
          couplings: [{
            type: "sum",
            range: { least: 0, most: 0 },
            terms: [
              { coordinate: { thing: ["gateB"], joint: "hinge" }, factor: 1 },
              { coordinate: { thing: ["gateA"], joint: "hinge" }, factor: -1 },
            ],
          }],
        },
      },
      digestTestContent,
      (f) => { layoutFaults.push(f); },
    );
    assert.deepEqual(layoutFaults, []);
    // Object way fixture keeps own joint id `drawn:hinge`.
    const wayFixture = state.fixtures.next.get("gateA")?.next.get("pass")?.value;
    assert.deepEqual(wayFixture?.jointIds, ["drawn:hinge"]);
    // Carrier car fixture keeps own joint id `drawn:hinge`.
    const carFixture = state.fixtures.next.get("hoist")?.next.get("cab")?.value;
    assert.deepEqual(carFixture?.jointIds, ["drawn:hinge"]);
    // Coupling law references own qualified joint ids for gateB and gateA (alongside the carrier's stop law).
    const couplingLaw = state.mechanism.laws.find((law) => law.id.endsWith("gateB/drawn:hinge"));
    assert.ok(couplingLaw, `Expected coupling law for gateB/drawn:hinge in ${JSON.stringify(state.mechanism.laws.map((l) => l.id))}`);
    assert.ok(couplingLaw.terms[0]!.id.endsWith("gateA/drawn:hinge"));

    // Missing control name reports public control name `hinge` among alternatives.
    const missingFaults: { readonly message: string; readonly feasible?: unknown }[] = [];
    environmentLayout(
      {
        scope: [],
        models,
        source: {
          type: "environment",
          id: "hall",
          entries: [
            { type: "place", id: "gateA", content: { type: "object", model: DOOR } },
            { type: "place", id: "gateB", content: { type: "object", model: DOOR } },
          ],
          couplings: [{
            type: "sum",
            range: { least: 0, most: 0 },
            terms: [
              { coordinate: { thing: ["gateB"], joint: "missing" }, factor: 1 },
              { coordinate: { thing: ["gateA"], joint: "hinge" }, factor: -1 },
            ],
          }],
        },
      },
      digestTestContent,
      (f) => { missingFaults.push(f); },
    );
    assert.equal(missingFaults.length, 1);
    assert.deepEqual(missingFaults[0]!.feasible, {
      kind: "alternatives",
      values: ["hinge", "drawn:hinge"],
    });

    // Invalid-target public control `x -> missing` shadows private joint `x` across
    // fill, couplings, ways, and alternatives (none accept or advertise `x`).
    const shadowedDoor: IEnvironmentInput.IModel = {
      ...drawnDoor,
      joints: [
        drawnDoor.joints[0]!,
        { ...drawnDoor.joints[0]!, id: "x" },
      ],
      controls: Object.assign(Object.create(null) as Record<string, string>, {
        hinge: "drawn:hinge",
        x: "missing",
      }),
    };
    const fillShadowFaults: string[] = [];
    openingFill(
      { ...placing(shadowedDoor), report: (f) => { fillShadowFaults.push(f.message); } },
      "house",
      { type: "model", model: DOOR, aperture: "way", joints: ["x"] },
      [],
    );
    assert.deepEqual(fillShadowFaults, ["Missing panel joint"]);

    const shadowModels: IEnvironmentInput["models"] = { next: new Map() };
    for (const owner of ["gateA", "gateB"]) {
      pathNode(shadowModels, placedModelPath(owner, DOOR)).value = shadowedDoor;
    }
    const shadowFaults: { readonly segments: readonly (string | number)[]; readonly feasible?: unknown }[] = [];
    environmentLayout(
      {
        scope: [],
        models: shadowModels,
        source: {
          type: "environment",
          id: "hall",
          entries: [
            {
              type: "place",
              id: "gateA",
              content: {
                type: "object",
                model: DOOR,
                grounds: ["deck"],
                ways: [{
                  id: "pass",
                  from: ["gateA", "deck"],
                  to: ["gateA", "end"],
                  points: ["deck", "end"],
                  width: 0.9,
                  joints: ["x"],
                }],
              },
            },
            { type: "place", id: "gateB", content: { type: "object", model: DOOR } },
          ],
          couplings: [{
            type: "sum",
            range: { least: 0, most: 0 },
            terms: [
              { coordinate: { thing: ["gateB"], joint: "x" }, factor: 1 },
              { coordinate: { thing: ["gateA"], joint: "hinge" }, factor: -1 },
            ],
          }],
        },
      },
      digestTestContent,
      (f) => { shadowFaults.push(f); },
    );
    assert.equal(shadowFaults.length, 2);
    for (const fault of shadowFaults) {
      assert.deepEqual(fault.feasible, {
        kind: "alternatives",
        values: ["hinge", "drawn:hinge"],
      });
    }
  });

  it("fits one hatch in a wall, a deck and a tube", () => {
    const hatchModel = door({ width: 0.9, at: 0 });
    const faults: string[] = [];
    const builder = {
      ...prepareModelBoxes(),
      lookup: () => hatchModel,
      report: (f: { readonly message: string }) => {
        faults.push(f.message);
      },
    } as unknown as IEnvironmentBuilder;

    const slabOutline = [
      { x: -3, y: -1 },
      { x: 3, y: -1 },
      { x: 3, y: 4 },
      { x: -3, y: 4 },
    ];
    const slopeAngle = Math.PI / 6; // 30-degree sloping deck
    const hosts: readonly IHostMatter[] = [
      {
        id: "wall-1",
        type: "wall",
        frame: environmentFrame({ x: 0, y: 0, z: 0 }),
        thickness: 0.25,
        outline: slabOutline,
      },
      {
        id: "deck-1",
        type: "slab",
        frame: {
          position: { x: 10, y: 0, z: 0 },
          rotation: {
            x: Math.sin(slopeAngle / 2),
            y: 0,
            z: 0,
            w: Math.cos(slopeAngle / 2),
          },
        },
        thickness: 0.2,
        outline: slabOutline,
      },
      {
        id: "deck-2",
        type: "slab",
        frame: environmentFrame({ x: 10, y: 3, z: 0 }),
        thickness: 0.2,
        outline: slabOutline,
      },
      {
        id: "deck-3",
        type: "slab",
        frame: environmentFrame({ x: 10, y: 6, z: 0 }),
        thickness: 0.2,
        outline: slabOutline,
      },
      {
        id: "tube-1",
        type: "tube",
        frame: environmentFrame({ x: 25, y: 0, z: 0 }),
        thickness: 0.15,
        radius: 2.5,
      },
    ];

    const hatchFill = {
      type: "model" as const,
      model: DOOR,
      aperture: "way",
      joints: ["leaf"],
      values: { leaf: 90 },
    };
    const inWall = cutHostOpening({
      builder,
      entryId: "hull",
      hosts,
      opening: {
        id: "wall-hatch",
        kind: "hatch",
        hostId: "wall-1",
        from: ["roomA"],
        to: ["roomB"],
        fill: hatchFill,
      },
    });
    const inDeck = cutHostOpening({
      builder,
      entryId: "hull",
      hosts,
      opening: {
        id: "deck-hatch",
        kind: "hatch",
        hostId: "deck-1",
        from: ["lower"],
        to: ["upper"],
        fill: hatchFill,
      },
    });
    const inTube = cutHostOpening({
      builder,
      entryId: "hull",
      hosts,
      opening: {
        id: "tube-hatch",
        kind: "hatch",
        hostId: "tube-1",
        from: ["inside"],
        to: null,
        fill: hatchFill,
      },
    });

    assert.deepEqual(faults, []);
    for (const res of [inWall, inDeck, inTube]) {
      assert.equal(res.applied, true);
      assert.deepEqual(res.faults, []);
      assert.equal(res.openEdges, 0);
      assert.equal(res.genusDelta, 1);
      assert.ok(res.passage !== null);
      assert.ok(res.sight !== null);
    }
    assert.deepEqual(inWall.clear, inDeck.clear);
    assert.deepEqual(inWall.clear, inTube.clear);
    assert.deepEqual(inWall.passage, inDeck.passage);
    assert.deepEqual(inWall.passage, inTube.passage);

    // Shaft names 2 of 3 decks: decks 1 and 2 are cut while deck 3 stays untouched/closed.
    const shaftDecks = ["deck-1", "deck-2"].map((hostId) =>
      cutHostOpening({
        builder,
        entryId: "shaft",
        hosts,
        opening: {
          id: `shaft-${hostId}`,
          kind: "hatch",
          hostId,
          from: ["lower"],
          to: ["upper"],
          fill: { type: "void", width: 1, height: 1 },
        },
      }),
    );
    assert.equal(shaftDecks.every((r) => r.applied && r.genusDelta === 1), true);
    const deck3Untouched = measureSlabCuts(slabOutline, 0.2, []);
    assert.equal(deck3Untouched.genusDelta, 0);
    assert.equal(deck3Untouched.removedVolume, 0);

    // Passage and sight answered separately: window admits sight without walkable passage.
    const windowRes = cutHostOpening({
      builder,
      entryId: "hull",
      hosts,
      opening: {
        id: "viewport",
        kind: "window",
        hostId: "wall-1",
        from: ["roomA"],
        to: null,
        fill: { type: "void", width: 1.2, height: 0.8 },
        sightOnly: true,
      },
    });
    assert.equal(windowRes.applied, true);
    assert.equal(windowRes.passage, null);
    assert.deepEqual(windowRes.sight, { x: 1.2, y: 0.8, z: 0 });

    // Incomplete cut reports missing depth and leaves matter whole.
    const shallow = cutHostOpening({
      builder,
      entryId: "hull",
      hosts,
      opening: {
        id: "blind-pocket",
        kind: "hatch",
        hostId: "wall-1",
        from: ["roomA"],
        to: ["roomB"],
        fill: { type: "void", width: 1, height: 1 },
        cutDepth: 0.1,
      },
    });
    assert.equal(shallow.applied, false);
    assert.ok(Math.abs(shallow.missingDepth - 0.15) < 1e-12);
    assert.equal(shallow.genusDelta, 0);
    assert.equal(shallow.removedVolume, 0);
    assert.equal(shallow.openEdges, 0);
    assert.equal(shallow.faults.length, 1);

    // Work bound: matter tested for one cut does not grow with distant walls (N=8 vs 2N=16).
    for (const n of [8, 16]) {
      const manyHosts: IHostMatter[] = Array.from({ length: n }, (_, idx) => ({
        id: `distant-${idx}`,
        type: "wall" as const,
        frame: environmentFrame({ x: idx * 20, y: 0, z: 0 }),
        thickness: 0.2,
        outline: slabOutline,
      }));
      const cut = cutHostOpening({
        builder,
        entryId: "hull",
        hosts: manyHosts,
        opening: {
          id: "single-cut",
          kind: "hatch",
          hostId: "distant-0",
          from: ["a"],
          to: ["b"],
          fill: { type: "void", width: 1, height: 1 },
        },
      });
      assert.equal(cut.hostsTested, 1);
      // Negative control: linear scan tests all n hosts.
      assert.ok(n > cut.hostsTested);
    }

    // End-to-end production path: IAutoMovieEnvironmentDeclaration.openings and enclosed.openings
    // resolve ID-only `hostId` references against real mass slabs, enclosed faces and building walls.
    const envFaults: { readonly message: string }[] = [];
    const envState = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "vessel",
          entries: [
            {
              type: "place",
              id: "deck",
              place: { offset: { x: 0, y: 0, z: 0 } },
              content: {
                type: "mass",
                height: 0.2,
                outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
                finish: { color: "#888888", material: "steel" },
              },
            },
            {
              type: "place",
              id: "hold",
              place: {},
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 6 },
                  height: 3,
                },
                openings: [
                  {
                    id: "region-skylight",
                    kind: "skylight",
                    hostId: "hold/ceiling",
                    from: ["hold"],
                    to: null,
                    fill: { type: "void", width: 1, height: 1 },
                    sightOnly: true,
                  },
                ],
              },
            },
            {
              type: "place",
              id: "house",
              place: { offset: { x: 20, y: 0, z: 0 } },
              content: {
                type: "building",
                wallThickness: 0.2,
                slabThickness: 0.1,
                finish: { color: "#cccccc", material: "stone" },
                levels: [
                  {
                    id: "low",
                    height: 3,
                    rooms: [
                      {
                        id: "room",
                        outline: { type: "rectangle", x: 0, z: 0, width: 5, depth: 5 },
                      },
                    ],
                  },
                ],
              },
            },
          ],
          openings: [
            {
              id: "mass-hatch",
              kind: "hatch",
              hostId: "deck",
              from: ["hold"],
              to: null,
              fill: { type: "void", width: 1, height: 1 },
            },
            {
              id: "wall-pass",
              kind: "hatch",
              hostId: "house/low/walls/0",
              from: ["house", "low", "room"],
              to: null,
              fill: { type: "void", width: 1, height: 1 },
            },
            {
              id: "blind-cut",
              kind: "hatch",
              hostId: "deck",
              from: ["hold"],
              to: null,
              fill: { type: "void", width: 1, height: 1 },
              cutDepth: 0.05,
            },
          ],
        },
      },
      digestTestContent,
      (f) => {
        envFaults.push(f);
      },
    );
    assert.ok(!envState.portals.some((p) => p.id === "vessel/hold/openings/region-skylight"));
    assert.ok(envState.portals.some((p) => p.id === "vessel/openings/mass-hatch"));
    assert.ok(envState.portals.some((p) => p.id === "vessel/openings/wall-pass"));
    assert.equal(envFaults.length, 1);
    assert.ok(envFaults[0]!.message.includes("0.15 m"));
  });

  it("cuts the published host without a hollow", () => {
    const read = (depth: number) => {
      const faults: string[] = [];
      const state = environmentLayout({
        scope: [], models: { next: new Map() },
        source: {
          type: "environment", id: "set",
          entries: ["deck", "other"].map((id) => ({
            type: "place", id, content: {
              type: "mass", height: 0.2, finish: { color: "#887766" },
              outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
            },
          })),
          openings: [{ id: "h", kind: "hatch", hostId: "deck", from: null, to: null,
            fill: { type: "void", width: 1, height: 1 }, cutDepth: depth }],
        },
      }, digestTestContent, (fault) => faults.push(fault.message));
      return { state, faults };
    };
    const whole = read(0.05);
    assert.match(whole.faults.join(), /0\.15 m/);
    const { state, faults } = read(0.2);
    assert.deepEqual(faults, []);
    const solids = state.collisions.filter((s) => s.entryId === "set/deck/facade");
    const volume = solids.reduce((sum, { geometry }) => {
      assert.equal(geometry.kind, "box");
      const { x, y, z } = geometry.halfExtents;
      return sum + 8 * x * y * z;
    }, 0);
    near(7.2 - volume, 0.2);
    const hit = (x: number) => solids.some(({ bounds: { min, max } }) =>
      min.x < x && max.x > x && min.z < 0.5 && max.z > 0.5);
    assert.equal(hit(0), false);
    assert.equal(hit(2), true);
    const ground = environmentGround(state.patches, new Set(["set/deck"]));
    assert.equal(ground({ spaceId: "set/deck", x: 0, z: 0.5 }), null);
    near(ground({ spaceId: "set/deck", x: 2, z: 0.5 })!.height, 0.2);
    const sibling = (s: typeof state) => s.collisions.filter((c) => c.entryId === "set/other/facade");
    assert.deepEqual(sibling(state), sibling(whole.state));
    assert.deepEqual(read(0.05).state.collisions, whole.state.collisions);
  });

  it("distinguishes root door passage from sight only", () => {
    for (const [leaf, sightOnly] of [[0, false], [90, true], [90, false]] as const) {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("set", DOOR)).value = door(whole);
      const state = environmentLayout({ scope: [], models, source: {
        type: "environment", id: "set",
        entries: ["a", "b"].map((id, i) => ({ type: "place", id, content: {
          type: "enclosed", extrude: {
            height: 3, outline: { type: "rectangle", x: -2, z: (i - 1) * 4, width: 4, depth: 4 },
          },
        } })),
        openings: [{ id: "door", kind: "door", from: ["a"], to: ["b"], sightOnly,
          host: { type: "wall", frame: environmentFrame(), thickness: 0.2 },
          fill: { type: "model", model: DOOR, joints: ["leaf"], values: { leaf }, aperture: "way" } }],
      } }, digestTestContent, (f) => assert.fail(f.message));
      assert.ok(state.drawings.some((d) => d.placement === "set/openings/door"));
      assert.deepEqual(state.portals.map((p) => p.spaceId), leaf && !sightOnly ? ["set/a", "set/b"] : []);
      assert.equal(state.links.length, leaf && !sightOnly ? 2 : 0);
      if (state.links.length) near(state.portals[0]!.width!, 0.86);
    }
  });

  it("resolves each opening id once per owner", () => {
    for (const ids of [["a", "b"], ["b", "a"]]) {
      const faults: (readonly (string | number)[])[] = [];
      const state = environmentLayout({ scope: [], models: { next: new Map() }, source: {
        type: "environment", id: "set",
        entries: ["a", "b", "c"].map((id, i) => ({ type: "place", id,
          place: { offset: { x: 10 * i, y: 0, z: 0 } }, content: {
            type: "mass", height: 1, finish: { color: "#111111" },
            outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 },
          } })),
        openings: [...ids, "c"].map((hostId, i) => ({
          id: i < 2 ? "h" : "other", kind: "hatch", hostId, from: null, to: null,
          fill: { type: "void", width: 1, height: 1 },
        })),
      } }, digestTestContent, (f) => faults.push(f.segments));
      assert.deepEqual(faults, [["openings", 1, "id"]]);
      assert.deepEqual(state.anchors.filter((a) => a.path[0] === "openings").map((a) => a.frame.position.x),
        [ids[0] === "a" ? 0 : 10, 20]);
    }
  });

  it("keeps host lookup stable when a second building repeats the wall key", () => {
    for (const order of [["A", "B"], ["B", "A"]]) {
      const faults: string[] = [];
      const state = environmentLayout({ scope: [], models: { next: new Map() }, source: {
        type: "environment", id: "set",
        entries: order.map((id) => ({ type: "place", id, place: { offset: { x: id === "A" ? 0 : 10, y: 0, z: 0 } },
          content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#aaaaaa" },
            levels: [{ id: "low", height: 3, rooms: [{ id: "r", outline: {
              type: "rectangle", x: 0, z: 0, width: 4, depth: 4,
            } }] }] } })),
        openings: ["low/walls/0", "B/low/walls/0"].map((hostId) => ({
          id: hostId, hostId, kind: "door", from: null, to: null, fill: { type: "void", width: 1, height: 2 },
        })),
      } }, digestTestContent, (f) => faults.push(f.message));
      assert.equal(faults.length, 1);
      assert.match(faults[0]!, /A\/low\/walls\/0.*B\/low\/walls\/0/);
      assert.equal(state.anchors.filter((a) => a.path[0] === "openings").length, 1);
    }
    for (const n of [8, 16]) {
      const hosts = Array.from({ length: n }, (_, i): IHostMatter => ({
        id: String(i), type: "slab", frame: environmentFrame(), thickness: 1,
        outline: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 2 }, { x: -1, y: 2 }],
      }));
      const cut = cutHostOpening({ builder: placing(door(whole)), entryId: "set", hosts,
        opening: { id: "h", kind: "hole", hostId: "0", from: null, to: null,
          fill: { type: "void", width: 1, height: 1 } } });
      assert.equal(cut.hostsTested, 1);
      assert.ok(n > cut.hostsTested);
    }
  });

  it("counts the handles of two cuts", () => {
    const slab = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 6 },
      { x: 0, y: 6 },
    ];
    const thickness = 0.25;
    const boxRing = (x0: number, y0: number, x1: number, y1: number) => [
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ];

    // Row 1: One through cut inside outline -> genus +1, 0 open edges, exact area * thickness removed.
    const one = measureSlabCuts(slab, thickness, [
      { id: "c1", ring: boxRing(1, 1, 3, 3) },
    ]);
    assert.equal(one.genusDelta, 1);
    assert.equal(one.openEdges, 0);
    assert.deepEqual(one.faults, []);
    assert.ok(Math.abs(one.removedVolume - 4 * thickness) < 1e-12);

    // Row 2: Two disjoint through cuts inside outline -> genus +2, 0 open edges.
    const twoDisjoint = measureSlabCuts(slab, thickness, [
      { id: "c1", ring: boxRing(1, 1, 3, 3) },
      { id: "c2", ring: boxRing(5, 1, 7, 3) },
    ]);
    assert.equal(twoDisjoint.genusDelta, 2);
    assert.equal(twoDisjoint.openEdges, 0);
    assert.deepEqual(twoDisjoint.faults, []);
    assert.ok(Math.abs(twoDisjoint.removedVolume - 8 * thickness) < 1e-12);

    // Row 3: Two overlapping through cuts -> genus +1, 1 finding, both cuts kept, 0 open edges.
    const twoOverlap = measureSlabCuts(slab, thickness, [
      { id: "c1", ring: boxRing(1, 1, 4, 3) },
      { id: "c2", ring: boxRing(3, 1, 6, 3) },
    ]);
    assert.equal(twoOverlap.genusDelta, 1);
    assert.equal(twoOverlap.openEdges, 0);
    assert.equal(twoOverlap.faults.length, 1);
    assert.ok(Math.abs(twoOverlap.removedVolume - 10 * thickness) < 1e-12);

    // Row 4: One cut crossing the outline (notch) -> genus unchanged (0), 0 open edges.
    const notch = measureSlabCuts(slab, thickness, [
      { id: "n1", ring: boxRing(-1, 2, 2, 4) },
    ]);
    assert.equal(notch.genusDelta, 0);
    assert.equal(notch.openEdges, 0);
    assert.deepEqual(notch.faults, []);
    assert.ok(Math.abs(notch.removedVolume - 4 * thickness) < 1e-12);

    // Row 5: One cut ending inside the slab -> genus unchanged (0), 0 open edges, slab stays whole, missing depth reported.
    const blind = measureSlabCuts(slab, thickness, [
      { id: "b1", ring: boxRing(1, 1, 3, 3), cutDepth: 0.1 },
    ]);
    assert.equal(blind.genusDelta, 0);
    assert.equal(blind.openEdges, 0);
    assert.equal(blind.removedVolume, 0);
    assert.equal(blind.faults.length, 1);
    assert.ok(blind.faults[0]!.message.includes("0.15 m"));
  });

  it("keeps literal host ids and rejects cuts outside the remaining material", () => {
    const faults: string[] = [];
    const state = environmentLayout({ scope: [], models: { next: new Map() }, source: {
      type: "environment", id: "set",
      entries: [{ type: "place", id: "house", content: {
        type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dddddd" },
        levels: [{ id: "low", height: 3, rooms: [{ id: "r",
          outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }] }],
      } }, { type: "place", id: "low/walls/0", place: { offset: { x: 10, y: 0, z: 0 } },
        content: { type: "mass", height: 1, finish: { color: "#bbbbbb" },
          outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 } } }],
      openings: [0, 0.5, 4].map((x) => ({
        id: String(x), hostId: "low/walls/0", kind: "hatch", from: null, to: null,
        fill: { type: "void", width: 1, height: 1 }, outline: [
          { x, y: 0 }, { x: x + 1, y: 0 }, { x: x + 1, y: 1 }, { x, y: 1 },
        ],
      })),
    } }, digestTestContent, (f) => faults.push(f.message));
    assert.ok(faults.some((f) => f.includes("misses")));
    assert.deepEqual(state.anchors.filter((a) => a.path[0] === "openings").map((a) => a.frame.position.x), [10.5, 11]);
    const ground = environmentGround(state.patches, new Set(["set/low%2Fwalls%2F0"]));
    const sample = (x: number) => ground({ spaceId: "set/low%2Fwalls%2F0", x, z: 0.5 });
    assert.equal(sample(10.75), null);
    assert.equal(sample(11.25), null);
    assert.equal(sample(11.75)?.height, 1);
  });

  it("reuses cached rest extents for unmoved door leaves and defers genusDelta in cutHostOpening", () => {
    // 1. Closed/unmoved door leaf reuses boxOf(part) without recomputing restExtent on part.geometry.
    let geometryReads: number = 0;
    const baseModel = door(whole);
    const panel = baseModel.scene.parts.find((p) => p.id === "panel")!;
    const rawGeom = panel.geometry;
    const spiedPanel: IAutoMovieModelPart = {
      ...panel,
      get geometry() {
        ++geometryReads;
        return rawGeom;
      },
    };
    const spiedModel: IEnvironmentInput.IModel = {
      ...baseModel,
      scene: {
        ...baseModel.scene,
        parts: baseModel.scene.parts.map((p) => (p.id === "panel" ? spiedPanel : p)),
      },
    };
    const closedFill = openingFill(
      placing(spiedModel),
      "set",
      { type: "model", model: DOOR, aperture: "way", joints: ["leaf"] },
      ["fill"],
    );
    assert.equal(closedFill.passage, null);
    // Unmoved leaf reads panel.geometry ONCE inside boxOf(part), zero extra restExtent reads!
    assert.equal(geometryReads, 1);

    // Opened leaf must still recompute transformed cover extent and admit passage.
    geometryReads = 0;
    const openFill = openingFill(
      placing(spiedModel),
      "set",
      { type: "model", model: DOOR, aperture: "way", joints: ["leaf"], values: { leaf: 90 } },
      ["fill"],
    );
    assert.ok(openFill.passage !== null && openFill.passage.x > 0.7);
    assert.equal(geometryReads, 2);

    // 2. cutHostOpening defers measureSlabCuts until genusDelta is actually read.
    let slabVertexReads: number = 0;
    const slabOutline = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 6 },
      { x: 0, y: 6 },
    ].map(({ x, y }) => ({
      get x() {
        ++slabVertexReads;
        return x;
      },
      y,
    }));
    const host: IHostMatter = {
      id: "wall",
      type: "wall",
      frame: environmentFrame(),
      thickness: 0.2,
      outline: slabOutline,
    };
    const cutRes = cutHostOpening({
      builder: placing(baseModel),
      entryId: "set",
      hosts: [host],
      opening: {
        id: "win",
        hostId: "wall",
        kind: "window",
        from: null,
        to: null,
        fill: { type: "void", width: 1, height: 1 },
        outline: [
          { x: 2, y: 1 },
          { x: 3, y: 1 },
          { x: 3, y: 2 },
          { x: 2, y: 2 },
        ],
      },
    });
    assert.equal(cutRes.applied, true);
    const readsBeforeGenus = slabVertexReads;
    assert.equal(cutRes.genusDelta, 1);
    const readsAfterFirstGenus = slabVertexReads;
    assert.ok(readsAfterFirstGenus > readsBeforeGenus, "expected lazy genusDelta computation on first read");
    assert.equal(cutRes.genusDelta, 1);
    assert.equal(slabVertexReads, readsAfterFirstGenus);

    // 3. measureSlabCuts skips pairwise boolean intersections on disjoint cuts via AABB pre-rejection.
    const counts: number[] = [];
    for (const n of [8, 16]) {
      let cutReads: number = 0;
      const cuts = Array.from({ length: n }, (_, i) => ({
        id: `c${i}`,
        ring: [
          { x: i * 3 + 0.5, y: 1 },
          { x: i * 3 + 1.5, y: 1 },
          { x: i * 3 + 1.5, y: 2 },
          { x: i * 3 + 0.5, y: 2 },
        ].map(({ x, y }) => ({
          get x() {
            ++cutReads;
            return x;
          },
          y,
        })),
      }));
      const slab = [
        { x: 0, y: 0 },
        { x: n * 3 + 2, y: 0 },
        { x: n * 3 + 2, y: 4 },
        { x: 0, y: 4 },
      ];
      const res = measureSlabCuts(slab, 0.2, cuts);
      assert.equal(res.genusDelta, n);
      assert.deepEqual(res.faults, []);
      counts.push(cutReads);
    }
    // Linear growth O(N) vs quadratic O(N^2): doubling N from 8 to 16 must stay well below 2.5x reads.
    assert.ok(counts[1]! <= counts[0]! * 2.5, `expected linear scaling on disjoint cuts, got N=8: ${counts[0]}, N=16: ${counts[1]}`);
  });
});
