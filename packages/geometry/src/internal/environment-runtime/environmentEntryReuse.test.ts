import type {
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import { saloonSpace } from "../test/part-model/saloonSpace";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { environmentCopies } from "./environmentCopies";
import { environmentElementResults } from "./environmentElementResults";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";

type Snapshot = environmentElementResults.ISnapshot;
type Source = IEnvironmentInput["source"];
type Place = Extract<IAutoMovieEnvironmentEntry, { type: "place" }>;

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 } as const;
const CRATE = { type: "reference", target: "model", id: "crate" } as const;
const WALK = { id: "walk", from: ["m0"], to: ["m1"], direction: "forward" } as const;

function block(
  id: string, x: number,
  { height = 1.5, color = "#888888", on, turn, z = 0 }: {
    readonly height?: number;
    readonly color?: string;
    readonly on?: readonly [string, ...string[]];
    readonly turn?: IAutoMovieRigidTransform["rotation"];
    readonly z?: number;
  } = {},
): Place {
  return {
    type: "place", id,
    place: { ...(on && { on }), offset: { x, y: 0, z }, ...(turn && { turn }) },
    content: {
      type: "mass", height, finish: { color },
      outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
    },
  };
}

function blocks(count: number, edit: (index: number) => Parameters<typeof block>[2] = () => ({})): Place[] {
  return Array.from({ length: count }, (_, i) => block("m" + i, 4 * i, edit(i)));
}

function parcel(
  id: string, x: number, height: number, options: Partial<IAutoMovieEnvironmentTerrain> = {},
): Place {
  return {
    type: "place", id, place: { offset: { x, y: 0, z: 40 } },
    content: {
      type: "terrain", width: 10, depth: 10, tolerance: 0.25, relief: { type: "plane", height },
      finish: { color: "#668855" }, ...options,
    },
  };
}

function borderTo(neighbor: string): IAutoMovieEnvironmentTerrain.IBorder {
  return { edge: "maxX", neighbor: [neighbor], neighborEdge: "minX", heightRule: "blend", blendWidth: 2 };
}

/** A box of 0.5 m whose look is its only part's material. */
function crate(look: string): IEnvironmentInput.IModel {
  const parts = [{
    id: "body", name: null, material: look, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 1, depth: 0.5 } },
    transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: UPRIGHT, scale: { x: 1, y: 1, z: 1 } },
  }];
  return {
    publication: {
      key: "crate-" + look,
      model: {
        id: "crate", name: "crate", parts, surfaces: {}, material: "wood", substances: {}, affordances: [],
        dimensions: { dbh: 0.5, height: 1 }, provenance: { units: { dbh: "m", height: "m" } },
      },
    },
    structure: () => "crate",
    scene: {
      id: "crate", name: null, parts, materials: [],
      affordances: [{ id: "seat", extent: null, width: 0.5, depth: 0.5,
        frame: { translation: { x: 0, y: 1, z: 0 }, rotation: UPRIGHT, scale: { x: 1, y: 1, z: 1 } } }],
    },
    fixed: ["body"], joints: [], laws: [],
    solids: { body: [{ id: "body", kind: "box", material: "wood",
      transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: UPRIGHT },
      halfExtents: { x: 0.25, y: 0.5, z: 0.25 } }] },
  } as unknown as IEnvironmentInput.IModel;
}

function yard(
  entries: readonly IAutoMovieEnvironmentEntry[],
  { models = {}, source, ...rest }: Partial<Omit<IEnvironmentInput, "models" | "source">> & {
    /** The look of the crate that each named entry places. */
    readonly models?: Readonly<Record<string, string>>;
    readonly source?: Partial<Source>;
  } = {},
): IEnvironmentInput {
  const tree: IEnvironmentInput["models"] = { next: new Map() };
  for (const [id, look] of Object.entries(models)) pathNode(tree, placedModelPath(id, CRATE)).value = crate(look);
  return { scope: [], models: tree, ...rest, source: { type: "environment", id: "yard", entries, ...source } };
}

const HATCH: NonNullable<Source["openings"]>[number] = {
  id: "hatch", kind: "hatch", hostId: "m0", from: null, to: null, fill: { type: "void", width: 0.4, height: 0.4 },
};
const bench: IEnvironmentInput.IPart = {
  path: ["bench"], opening: false, model: crate("oak"),
  frame: { position: { x: 0, y: 0, z: 9 }, rotation: UPRIGHT },
};
const wing = saloonSpace("yard").layout.entries[0] as Place;

/** The saloon behind the yard, with other values of its building. */
function saloon(options: Parameters<typeof saloonSpace>[1]): Place {
  const entry = saloonSpace("yard", options).layout.entries[0] as Place;
  return { ...entry, place: { offset: { x: 0, y: 0, z: -30 } } };
}

const seats: Place = {
  type: "place", id: "seats", content: {
    type: "furnishing", room: { type: "room", room: ["wing", "ground", "hall"] },
    rows: [{ id: "row", keys: ["a", "b"], wall: "-z", gap: 0.2,
      pieces: [{ id: "stool", model: CRATE, relation: { type: "at", at: { x: 0, z: 0 } } }] }],
  },
};

/** Evaluate an edit, and require every product and the order of its findings to be those of a fresh layout. */
function step(input: IEnvironmentInput, previous?: Snapshot): { readonly warm: Snapshot; readonly cold: Snapshot } {
  const cold = environmentElementResults.evaluate(input, digestTestContent);
  const warm = environmentElementResults.evaluate(input, digestTestContent, previous);
  assert.deepEqual(warm.state, cold.state);
  assert.deepEqual(told(warm), told(cold));
  return { warm, cold };
}

function told({ faults }: Snapshot): unknown[] {
  return faults.map((f) => [f.segments, f.message, f.origin?.segments ?? null, f.feasible ?? null, f.measured ?? null]);
}

/** The entries lowered by each input in turn, after the first one is laid out. */
function lowerings(inputs: readonly IEnvironmentInput[]): number[] {
  let previous: Snapshot = step(inputs[0]!).warm;
  return inputs.slice(1).map((input) => {
    previous = step(input, previous).warm;
    return previous.counts.elementsLowered;
  });
}

describe("entries retained beside relations", () => {
  it("lowers only what the first relation reaches into and what the last one leaves", () => {
    const site = (count: number, relation?: string): IEnvironmentInput => yard([
      ...blocks(count),
      parcel("west", 0, 0, relation === "border" ? { borders: [borderTo("east")] } : {}),
      parcel("east", 10, 0.4),
      saloon({}),
      ...(relation === "furnishing" ? [seats] : []),
    ], {
      models: { seats: "oak" },
      ...(relation === "link" && { spaceLinks: [WALK] }),
      ...(relation === "part" && { parts: [bench] }),
      ...(relation === "opening" && { source: { openings: [HATCH] } }),
    });
    // A border changes the parcel that states it, and a furnishing is a new entry.
    const expected = { link: [0, 0], opening: [0, 0], part: [0, 0], border: [1, 1], furnishing: [1, 0] };
    for (const [relation, work] of Object.entries(expected))
      for (const count of [4, 8]) {
        const plain = step(site(count));
        const joined = step(site(count, relation), plain.warm);
        assert.deepEqual(joined.cold.faults, [], relation);
        assert.notDeepEqual(joined.warm.state, plain.warm.state, relation);
        const apart = step(site(count), joined.warm);
        assert.deepEqual(apart.warm.state, plain.warm.state);
        assert.deepEqual([joined, apart].map(({ warm }) => warm.counts.elementsLowered), work, relation);
        // Without a retained form both edits lower the whole yard.
        assert.ok(joined.cold.counts.elementsLowered >= count + 3);
        assert.ok(apart.cold.counts.elementsLowered >= count + 3);
        if (relation === "link") assert.equal(joined.warm.counts.collisionsEvaluated, 0);
      }
  });

  it("lowers the edited entry and its readers alone beside a relation, and again on undo", () => {
    for (const count of [4, 8]) {
      const site = (edit: "none" | "height" | "move" | "end" | "room"): IEnvironmentInput => yard([
        ...blocks(count, (i) => i === 2 && edit === "height" ? { height: 2 }
          : i === 2 && edit === "move" ? { z: 3 } : i === 1 && edit === "end" ? { z: 3 } : {}),
        saloon({ building: { slabThickness: edit === "room" ? 0.2 : 0.1 } }),
        seats,
        { type: "connect", id: "bridge", content: { type: "passage", from: ["m0"], to: ["m1"], width: 1,
          finish: { color: "#777777" }, form: { type: "bridge", thickness: 0.1 } } },
      ], { models: { seats: "oak" }, spaceLinks: [WALK] });
      const [height, undo, move, back, end, home, room, last] = lowerings([
        site("none"), site("height"), site("none"), site("move"), site("none"),
        site("end"), site("none"), site("room"), site("none"),
      ]);
      assert.deepEqual([height, undo], [1, 1]);
      // A moved block keeps its shape, and the bridge to it is laid again.
      assert.deepEqual([move, back, end, home], [0, 0, 1, 1]);
      // The furnishing stands in the building that changed.
      assert.ok(room! >= 1 && room! <= 2 && last === room, `${room} ${last}`);
    }
  });

  it("brings repainted entries to the next structural edit without lowering them", () => {
    for (const count of [4, 8]) {
      const site = (color: string, look: string, height: number): IEnvironmentInput => yard([
        ...blocks(count, (i) => i === 0 ? { color } : i === 2 ? { height } : {}),
        parcel("west", 0, 0, { finish: { color }, borders: [borderTo("east")] }),
        parcel("east", 10, 0.4, { finish: { color } }),
        saloon({ building: { finish: { color } } }),
        seats,
        { type: "place", id: "box", place: { offset: { x: 0, y: 0, z: 9 } }, content: { type: "object", model: CRATE } },
        { type: "place", id: "vase", place: { offset: { x: 4, y: 0, z: 9 } },
          content: { type: "object", model: CRATE, prop: {} } },
      ], { models: { seats: look, box: look, vase: look } });
      const plain = step(site("#112233", "oak", 1.5));
      const painted = step(site("#ddccbb", "oak", 1.5), plain.warm);
      const recast = step(site("#ddccbb", "ash", 1.5), painted.warm);
      const raised = step(site("#ddccbb", "ash", 2), recast.warm);
      const undone = step(site("#112233", "oak", 1.5), raised.warm);
      assert.notDeepEqual(painted.cold.state.drawings, plain.cold.state.drawings);
      assert.notDeepEqual(recast.cold.state.drawings, painted.cold.state.drawings);
      assert.deepEqual(undone.warm.state, plain.warm.state);
      assert.deepEqual([painted, recast, raised, undone].map(({ warm }) => warm.counts.elementsLowered), [0, 0, 1, 1]);
      assert.deepEqual([painted, recast].map(({ warm }) => warm.counts.collisionsEvaluated), [0, 0]);
      // A fresh layout lowers all of them, so a repaint that lost its record would show in the third count.
      assert.equal(raised.cold.counts.elementsLowered, count + 6);
    }
  });

  it("keeps refused and failed entries while another one changes", () => {
    for (const count of [4, 8]) {
      const site = (height: number, linked: boolean): IEnvironmentInput => yard([
        ...blocks(count, (i) => i === 0 ? { height } : i === 2 ? { on: ["late"] } : i > 2 ? { on: ["nowhere"] } : {}),
        block("waiting", 0, { on: ["sunk"], z: 9 }),
        block("before", -4, { on: ["sunk", "absent"], z: 9 }),
        block("sunk", 4, { height: -1, z: 9 }),
        block("late", 8, { on: ["sunk"], z: 9 }),
        // The root is published during placement, before height fails.
        // A missing subanchor must still fail on either side of its owner.
        block("after", 12, { on: ["sunk", "absent"], z: 9 }),
      ], linked ? { spaceLinks: [WALK] } : {});
      const first = step(site(1.5, true));
      assert.ok(first.cold.faults.length >= count - 3 + 3, JSON.stringify({ count, faults: told(first.cold) }));
      assert.deepEqual(first.cold.faults.map((fault) => fault.segments), [
        ...Array.from({ length: count - 3 }, (_, i) => ["entries", "m" + (i + 3), "place", "on"]),
        ["entries", "before", "place", "on"],
        ["entries", "after", "place", "on"],
        ["entries", "sunk", "content", "height"],
      ]);
      assert.deepEqual(lowerings([site(1.5, true), site(2, true), site(2, false), site(1.5, false), site(1.5, true)]),
        [1, 0, 1, 0]);
    }
  });

  it("shares planted prototypes after their first planter leaves and as looks part and meet", () => {
    for (const bordered of [false, true]) {
      const site = (planters: readonly string[], look: string): IEnvironmentInput => yard([
        ...blocks(2),
        ...planters.map((id) => parcel(id, 10 * Number(id.slice(1)), 0, {
          plantings: [{ id: "wood", area: { type: "rectangle", x: 1, z: 1, width: 8, depth: 8 }, spacing: 2, count: 4,
            species: [{ id: "crate", model: CRATE, trunk: 0.5 }] }],
          ...(bordered && { borders: [borderTo("p" + (Number(id.slice(1)) + 1))] }),
        })),
      ], { models: { p0: "oak", p1: "oak", p2: look }, spaceLinks: [WALK], source: { seed: 17 } });
      const prototypes = ({ warm }: ReturnType<typeof step>): string[] =>
        (warm.state.instanceModels ?? []).map(({ key }) => key);
      const all = step(site(["p0", "p1", "p2"], "oak"));
      assert.equal(all.cold.state.instances.length, 3);
      const fewer = step(site(["p1", "p2"], "oak"), all.warm);
      const parted = step(site(["p1", "p2"], "ash"), fewer.warm);
      const met = step(site(["p1", "p2"], "oak"), parted.warm);
      assert.deepEqual([all, fewer, parted, met].map(prototypes),
        [["crate-oak"], ["crate-oak"], ["crate-oak", "crate-ash"], ["crate-oak"]]);
      assert.deepEqual([fewer, parted, met].map(({ warm }) => warm.counts.elementsLowered), [0, 0, 0]);
    }
  });

  it("reads a practical light's socket again after its body changes material", () => {
    const site = (look: string): IEnvironmentInput => yard([
      ...blocks(4),
      { type: "place", id: "lamp", place: { offset: { x: 0, y: 0, z: 9 } }, content: { type: "object", model: CRATE } },
      { type: "place", id: "glow", place: { offset: { x: 0, y: 2, z: 9 } }, content: {
        type: "light",
        light: { type: "point", intensity: 1, range: 4, color: { r: 1, g: 1, b: 1, a: null, hex: null } },
        practical: { entryId: "lamp", partId: "body", materialId: "glass", affordanceId: "seat" },
      } },
    ], { models: { lamp: look } });
    let previous: Snapshot | undefined;
    for (const look of ["glass", "soot", "glass"]) {
      const { warm } = step(site(look), previous);
      assert.deepEqual(warm.faults.map((f) => f.message), look === "glass" ? [] : ["Unresolved practical light glow"]);
      assert.equal(warm.state.lights[0]!.practical !== null, look === "glass");
      if (previous) assert.equal(warm.counts.elementsLowered, 0);
      previous = warm;
    }
  });

  it("tells of an unreadable color as a fresh layout does", () => {
    const site = (color: string): IEnvironmentInput =>
      yard(blocks(4, (i) => i === 0 ? { color } : {}), { spaceLinks: [WALK] });
    let previous: Snapshot | undefined;
    for (const color of ["#112233", "blueish", "#112233"]) {
      const { warm } = step(site(color), previous);
      assert.equal(warm.faults.length > 0, color === "blueish");
      if (previous) assert.equal(warm.counts.elementsLowered, 1);
      previous = warm;
    }
  });

  it("moves the whole site and lowers no upright entry", () => {
    const site = (x: number): IEnvironmentInput => yard(blocks(4), {
      spaceLinks: [WALK], source: { frame: { position: { x, y: 0, z: 0 }, rotation: UPRIGHT } },
    });
    assert.deepEqual(lowerings([site(0), site(5), site(0)]), [0, 0]);
  });

  it("recalls the entries of a child that is laid out with its parent", () => {
    const work: number[][] = [];
    for (const count of [4, 8]) {
      const site = (height: number, color: string, outside: number): IEnvironmentInput => yard(
        [block("gate", -9, { height: outside })],
        { layouts: [{
          path: ["court"], frame: { position: { x: 0, y: 0, z: 20 }, rotation: UPRIGHT },
          input: yard(blocks(count, (i) => i === 0 ? { height } : i === 1 ? { color } : {}), {
            source: { id: "court", links: [WALK] },
          }),
        }] },
      );
      const plain = step(site(1.5, "#112233", 1.5));
      const beforePaint = structuredClone(plain.warm.state.drawings);
      const painted = step(site(1.5, "#ddccbb", 1.5), plain.warm);
      assert.notDeepEqual(painted.cold.state.drawings, beforePaint);
      const outside = step(site(1.5, "#ddccbb", 2), painted.warm);
      assert.deepEqual(plain.warm.state.drawings, beforePaint);
      // Changing the gate forces a layout replay. Only the gate drawing
      // can change, so the repainted child must stay visible throughout.
      const child = (snapshot: Snapshot) => snapshot.state.drawings.filter(({ placement }) =>
        snapshot.state.layout.placements.some((row) => row.id === placement && row.path[0] === "court"));
      assert.equal(child(outside.warm).length, count);
      assert.deepEqual(child(outside.warm), child(painted.warm));
      const inside = step(site(2, "#ddccbb", 2), outside.warm);
      const undone = step(site(1.5, "#112233", 1.5), inside.warm);
      assert.deepEqual(undone.warm.state, plain.warm.state);
      assert.deepEqual([painted, outside, inside].map(({ warm }) => warm.counts.childSpacesLowered), [0, 0, 1]);
      work.push([inside.warm.counts.collisionsEvaluated, inside.cold.counts.collisionsEvaluated]);
    }
    // One edited block among 4 builds what it builds among 8. A fresh layout builds four more.
    const [[few, fewCold], [many, manyCold]] = work as [[number, number], [number, number]];
    assert.equal(few, many);
    assert.equal(manyCold - fewCold, 4 * few);
  });

  it("lays a tilted entry out in the coordinates of a complete layout", () => {
    const lean = { x: Math.sin(0.1), y: 0, z: 0, w: Math.cos(0.1) };
    const entries = [block("m0", 0, { turn: lean }), block("m1", 4), block("top", 0.25, { on: ["m0"] })];
    for (const frame of [undefined, { position: { x: 0.3, y: 1, z: 0.7 }, rotation: lean }])
      for (const spaceLinks of [[], [WALK]]) {
        const input = yard(frame ? [...blocks(3), saloon({})] : entries, { spaceLinks, source: frame ? { frame } : {} });
        const { cold: { state } } = step(input);
        const whole = environmentLayout(input, digestTestContent, () => {});
        assert.deepEqual(state.layout.placements, whole.layout.placements);
        assert.deepEqual(state.layout.spaces, whole.layout.spaces);
        assert.deepEqual(state.anchors, whole.anchors);
        assert.deepEqual(state.patches, whole.patches);
        assert.deepEqual(state.collisions, whole.collisions);
        // The rooms of a leaning site have frames of their own.
        assert.ok(!frame || state.layout.spaces.some((space) => space.frame !== undefined));
      }
  });

  it("keeps a carrier while another entry or the look of its car changes", () => {
    for (const count of [4, 8]) {
      const site = (look: string, rest: number, height: number): IEnvironmentInput => {
        const ride: Place = {
          type: "place", id: "ride", place: { offset: { x: 0, y: 0, z: 9 } }, content: {
            type: "carrier", way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }] },
            sections: [{ id: "track", finish: { color: "#eeeeee" }, segments: 2,
              outlines: [[{ x: -0.5, y: -0.2 }, { x: 0.5, y: -0.2 }, { x: 0.5, y: 0 }, { x: -0.5, y: 0 }]] }],
            cars: [{ id: "cart", model: CRATE, rest }],
          },
        };
        return yard([...blocks(count, (i) => i === 2 ? { height } : {}), ride], { models: { ride: look } });
      };
      const plain = step(site("oak", 2, 1.5));
      assert.deepEqual(plain.cold.faults, []);
      const inputs = [["oak", 2, 2], ["ash", 2, 2], ["ash", 3, 2], ["ash", 3, 1.5], ["oak", 2, 1.5]] as const;
      assert.deepEqual(lowerings([site("oak", 2, 1.5), ...inputs.map(([look, rest, height]) => site(look, rest, height))]),
        [1, 0, 1, 1, 1]);
      assert.equal(plain.cold.counts.elementsLowered, count + 1);
    }
  });

  it("lowers only the entry whose own or installed joints are posed", () => {
    const turned = (degrees: number): IAutoMovieRigidTransform["rotation"] => {
      const half: number = degrees * (Math.PI / 360);
      return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
    };
    const gate = {
      ...crate("oak"), controls: { open: "swing" },
      joints: [{ id: "swing", parent: null, axes: [{ direction: { x: 0, y: 1, z: 0 }, unit: "deg", home: 0 }],
        rest: { translation: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT } }],
    } as unknown as IEnvironmentInput.IModel;
    const leaf: IEnvironmentInput.IPart =
      { ...bench, path: ["m0", "leaf"], opening: true, openingJoints: ["swing"], model: gate };
    const posture = (degrees: number): IEnvironmentInput.IPosture => ({
      sample: {
        state: { swing: [degrees] }, affordances: gate.scene.affordances ?? [],
        parts: gate.scene.parts.map((part) =>
          ({ ...part, transform: { ...part.transform!, rotation: turned(degrees) } })),
      } as unknown as IEnvironmentInput.IPosture["sample"],
    });
    // A leaf that is installed in the first block, and an object that has the joint itself.
    for (const installed of [true, false])
      for (const count of [4, 8]) {
        const site = (degrees: number, height: number): IEnvironmentInput => {
          const input = yard([
            ...blocks(count, (i) => i === 2 ? { height } : {}),
            ...(installed ? [] : [{ type: "place", id: "gate", place: { offset: { x: 0, y: 0, z: 9 } },
              content: { type: "object", model: CRATE } } satisfies Place]),
          ], {
            spaceLinks: [WALK],
            ...(installed && { parts: [leaf] }),
            ...(degrees && { postures: new Map([[installed ? "yard/m0/leaf" : "yard/gate", posture(degrees)]]) }),
          });
          if (!installed) pathNode(input.models, placedModelPath("gate", CRATE)).value = gate;
          return input;
        };
        const shut = step(site(0, 1.5));
        const ajar = step(site(30, 1.5), shut.warm);
        assert.notDeepEqual(ajar.warm.state.collisions, shut.warm.state.collisions);
        assert.equal(ajar.warm.counts.elementsLowered, 1);
        assert.deepEqual(lowerings([site(30, 1.5), site(60, 1.5), site(60, 2), site(0, 1.5)]), [1, 1, 2]);
        const again = step(site(0, 1.5), ajar.warm);
        assert.deepEqual(again.warm.state, shut.warm.state);
      }
  });

  it("gives copies and installed parts another look without lowering an entry", () => {
    for (const prop of [undefined, {}])
      for (const count of [4, 8]) {
        const site = (look: string, x: number, height: number): IEnvironmentInput => {
          const model: Extract<Place["content"], { type: "object" }>["model"] = {
            part: { type: "reference", target: "part-model", id: "crate" },
            copies: ["a", "b", "c"].map((key, i) =>
              ({ key, frame: { xyz: [2 * i + (key === "b" ? x : 0), 0, 0], xyzw: [0, 0, 0, 1] } })),
          };
          const input = yard([
            ...blocks(count, (i) => i === 2 ? { height } : {}),
            { type: "place", id: "stack", place: { offset: { x: 0, y: 0, z: 15 } },
              content: { type: "object", model, ...(prop && { prop }) } },
          ], { parts: [{ ...bench, model: crate(look) }] });
          for (const copy of environmentCopies(model) ?? [])
            pathNode(input.models, placedModelPath("stack", copy.model)).value ??= crate(look);
          return input;
        };
        const plain = step(site("oak", 0, 1.5));
        assert.deepEqual(plain.cold.faults, []);
        const recast = step(site("ash", 0, 1.5), plain.warm);
        // The three copies and the bench show the new look on the bodies that they had.
        const looks = ({ warm }: ReturnType<typeof step>): (string | undefined)[] =>
          warm.state.layout.placements.filter(({ model }) => model !== null).map(({ model }) => model?.key);
        assert.deepEqual(looks(recast), ["crate-ash", "crate-ash", "crate-ash", "crate-ash"]);
        assert.deepEqual(recast.warm.state.collisions, plain.warm.state.collisions);
        assert.equal(recast.warm.counts.collisionsEvaluated, 0);
        assert.deepEqual(lowerings([
          site("oak", 0, 1.5), site("ash", 0, 1.5), site("ash", 0, 2), site("ash", 0.5, 2), site("oak", 0, 1.5),
        ]), [0, 1, 1, 2]);
      }
  });

  it("lowers an entry in place where a child holds one of its names", () => {
    const site = (name: string): IEnvironmentInput => yard([...blocks(4), wing], {
      layouts: [{ path: ["wing", "ground"], input: yard([block(name, 1)], { source: { id: "inner" } }) }],
    });
    const clear = step(site("shelf"));
    const crossed = step(site("hall"), clear.warm);
    const undone = step(site("shelf"), crossed.warm);
    assert.ok(crossed.cold.faults.length > 0);
    assert.deepEqual(undone.warm.state, clear.warm.state);
    for (const { warm } of [crossed, undone]) assert.ok(warm.counts.elementsLowered <= 1);
  });

  it("lowers the entries of a caller's kind each time and keeps the built-in ones", () => {
    interface IBeacon {
      readonly type: "beacon";
      readonly finish: IAutoMovieEnvironmentFinish;
    }
    const beacon: IEnvironmentKind<IBeacon> = {
      lay: (builder, id, _body, { frame }) => () => builder.record({
        id: builder.qualify([id]), entryId: id, path: [id], iterations: [], frame, model: null, bounds: null,
        anchored: true, anchoredParts: [],
      }),
    };
    const kinds = new Map([["beacon", beacon as unknown as IEnvironmentKind<unknown>]]);
    const tower = { type: "place", id: "tower",
      content: { type: "beacon", finish: { color: "#ffffff" } } } as unknown as Place;
    for (const count of [4, 8]) {
      const site = (height: number, z: number): IEnvironmentInput =>
        yard([...blocks(count, (i) => i === 0 ? { height } : i === 1 ? { z } : {}), tower], { kinds });
      assert.deepEqual(lowerings([site(1.5, 0), site(1.5, 0), site(2, 0), site(2, 3), site(1.5, 0)]), [1, 2, 1, 2]);
    }
  });
});
