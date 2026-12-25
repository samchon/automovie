import type {
  IAutoMovieEnvironmentPlace, IAutoMovieEnvironmentRoomFace, IAutoMovieModelPart, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";
import { roomFaces } from "./roomFaces";

type Face = IAutoMovieEnvironmentRoomFace;
type Building = Extract<IEnvironmentInput["source"]["entries"][number]["content"], { type: "building" }>;
type Body = Partial<Building> & Pick<Building, "levels">;

const WINDOW = { type: "reference", target: "model", id: "window" } as const;

/** A window of 1 m by 1 m: a glass pane of 0.8 m in a frame of four wooden bars of 0.1 m. */
function windowModel(): IEnvironmentInput.IModel {
  const box = (id: string, width: number, height: number, x: number, y: number): IAutoMovieModelPart => ({
    id, name: null, material: null, attachedBone: null, geometry: { type: "primitive", shape: { type: "box", width, height, depth: 0.05 } },
    transform: { translation: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  });
  const parts: IAutoMovieModelPart[] = [
    box("sill", 1, 0.1, 0, 0.05), box("head", 1, 0.1, 0, 0.95),
    box("left", 0.1, 0.8, -0.45, 0.5), box("right", 0.1, 0.8, 0.45, 0.5), box("pane", 0.8, 0.8, 0, 0.5),
  ];
  const model = { id: "window", surfaces: { pane: "smoked" }, substances: { smoked: { density: 2500 } }, material: "wood" };
  // The layout reads no more of a publication and its scene than this.
  return { publication: { key: "window", model }, scene: { id: "window", name: null, parts, materials: [] },
    fixed: [], joints: [], laws: [], solids: {} } as unknown as IEnvironmentInput.IModel;
}

function build(body: Body, place: IAutoMovieEnvironmentPlace = {}): IEnvironmentState {
  const models: IEnvironmentInput["models"] = { next: new Map() };
  pathNode(models, placedModelPath("house", WINDOW)).value = windowModel();
  return environmentLayout({ scope: [], models, source: { type: "environment", id: "yard", entries: [{ type: "place", id: "house", place,
    content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff", material: "stone" }, ...body } }] } },
    digestTestContent, (fault) => assert.fail(fault));
}

/** The area vector of a ring, which points to where it runs against the clock. */
function areaVector(ring: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [i, a] of ring.entries()) {
    const b: IAutoMovieVector3 = ring[(i + 1) % ring.length]!;
    sum.x += (a.y * b.z - a.z * b.y) / 2;
    sum.y += (a.z * b.x - a.x * b.z) / 2;
    sum.z += (a.x * b.y - a.y * b.x) / 2;
  }
  return sum;
}
const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const near = (actual: number, expected: number, label?: string): void =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${label ?? ""} ${actual} against ${expected}`);
const area = (face: Face): number => [face.outline, ...face.holes].reduce((sum, ring) => sum + dot(areaVector(ring), face.normal), 0);

/** Check that the faces close a room of a volume, each turned into it. */
function encloses(faces: readonly Face[], volume: number): void {
  const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let held: number = 0;
  for (const face of faces) {
    assert.ok(area(face) > 0, face.id);
    for (const ring of [face.outline, ...face.holes, ...face.openings.map(({ outline }) => outline)])
      for (const point of ring) near(dot(point, face.normal), dot(face.outline[0]!, face.normal), face.id);
    for (const { outline } of face.openings) assert.ok(dot(areaVector(outline), face.normal) > 0, face.id);
    for (const axis of ["x", "y", "z"] as const) sum[axis] += area(face) * face.normal[axis];
    held -= area(face) * dot(face.outline[0]!, face.normal) / 3;
  }
  for (const axis of ["x", "y", "z"] as const) near(sum[axis], 0, axis);
  near(held, volume, "volume");
}

const HALL = { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } } as const;
const DEN = { id: "den", outline: { type: "rectangle", x: 6, z: 1, width: 3, depth: 2 } } as const;

describe("roomFaces", () => {
  it("closes a room by its floor, its ceiling and every straight wall with its own material", () => {
    const state: IEnvironmentState = build({ floor: { color: "#aa8855", material: "wood" }, levels: [{ id: "low", height: 2.8, rooms: [HALL, DEN],
      walls: [{ from: "hall", to: "den", finish: { color: "#dddddd", material: "brick" } }] }] },
      { offset: { x: 3, y: 1, z: -2 }, turn: { x: 0, y: Math.sin(0.3), z: 0, w: Math.cos(0.3) } });
    const faces: readonly Face[] = roomFaces(state, "yard/house/low/hall");
    encloses(faces, 5.8 * 3.8 * 2.8);
    const [floor, ceiling, ...walls] = faces;
    assert.deepEqual([floor!.id, floor!.kind, floor!.material, ceiling!.id, ceiling!.kind, ceiling!.material],
      ["low/hall/floor", "floor", "wood", "low/hall/ceiling", "ceiling", "stone"]);
    near(floor!.outline[0]!.y, 1);
    near(ceiling!.outline[0]!.y, 3.8);
    // The side to the den is three walls: past the den, along it, and past it again.
    assert.equal(walls.length, 6);
    const shared: readonly Face[] = walls.filter(({ behind }) => behind !== null);
    assert.deepEqual(shared.map(({ behind, material }) => [behind, material]), [["yard/house/low/den", "brick"]]);
    near(area(shared[0]!), 2 * 2.8);
    encloses(roomFaces(state, "yard/house/low/den"), 2.8 * 1.8 * 2.8);
  });

  it("follows any plan, with inward corners and a pillar", () => {
    const plan = [[0, 0], [7, 0], [5, 3], [3, 3], [3, 6], [0, 6]].map(([x, z]) => ({ x: x!, z: z! }));
    const pillar = [[1, 1], [2, 1], [2, 2], [1, 2]].map(([x, z]) => ({ x: x!, z: z! }));
    const faces: readonly Face[] = roomFaces(build({ levels: [{ id: "low", height: 3,
      rooms: [{ id: "loft", outline: { type: "polygon", vertices: plan, holes: [pillar] } }] }] }), "yard/house/low/loft");
    // The inner plan keeps 0.1 m from the outline, and the pillar grows by as much.
    const slant: number = Math.hypot(2, 3) / 3 * 0.1;
    const top: number = 7 - slant - 0.1 * 2 / 3 - 0.1;
    const low: number = 5 + 0.1 * 2 / 3 - slant - 0.1;
    encloses(faces, ((top + low) / 2 * 2.8 + 2.8 * 3 - 1.2 * 1.2) * 3);
    assert.equal(faces[0]!.holes.length, 1);
    assert.equal(faces.length, 2 + 6 + 4);
  });

  it("names what each opening leads to and cuts it at the room's corner", () => {
    const state: IEnvironmentState = build({ levels: [
      { id: "low", height: 2.8, rooms: [HALL, DEN], openings: [{ id: "door", kind: "passage", wall: { from: "hall", to: "den" },
        along: { align: "start" }, fill: { type: "void", width: 1, height: 2 } }] },
      { id: "high", height: 3, rooms: [HALL] }],
      stairs: [{ id: "rise", from: { level: "low", room: "hall" }, to: { level: "high", room: "hall" }, width: 1,
        run: { type: "between", from: { x: 1, z: 1 }, to: { x: 5, z: 1 } }, steps: { count: 16 } }] });
    const openings = (space: string) => roomFaces(state, space).flatMap((face) => face.openings.map((opening) =>
      ({ in: face.kind, id: opening.id, to: opening.to, fill: opening.fill, area: dot(areaVector(opening.outline), face.normal) })));
    const hall = openings("yard/house/low/hall");
    assert.deepEqual(hall.map(({ in: kind, id, to, fill }) => [kind, id, to, fill]),
      [["ceiling", "stairs/rise", "yard/house/high/hall", []], ["wall", "low/door", "yard/house/low/den", []]]);
    near(hall[0]!.area, 4);
    near(hall[1]!.area, 2);
    // The den's corner stands 0.1 m into the door.
    const den = openings("yard/house/low/den");
    assert.deepEqual(den.map(({ id, to }) => [id, to]), [["low/door", "yard/house/low/hall"]]);
    near(den[0]!.area, 0.9 * 2);
    assert.deepEqual(openings("yard/house/high/hall").map(({ in: kind, id, to }) => [kind, id, to]),
      [["floor", "stairs/rise", "yard/house/low/hall"]]);
  });

  it("takes a gable with an oculus as it is drawn, and an open storey without a ceiling", () => {
    const oculus = Array.from({ length: 8 }, (_, i) => ({ x: 0.5 * Math.cos(i * Math.PI / 4), y: 0.5 * Math.sin(i * Math.PI / 4) }));
    const front = { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } } as const;
    const state: IEnvironmentState = build({ levels: [{ id: "low", height: 3, open: true, rooms: [HALL],
      walls: [{ ...front, outline: [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 3 }, { x: 3, y: 5 }, { x: 0, y: 3 }] }],
      openings: [{ id: "rose", kind: "window", wall: front, sill: 3.5, fill: { type: "void", width: 1, height: 1 }, outline: oculus }] }] });
    const faces: readonly Face[] = roomFaces(state, "yard/house/low/hall");
    assert.deepEqual(faces.map(({ kind }) => kind), ["floor", "wall", "wall", "wall", "wall"]);
    const [gable, ...others] = faces.filter(({ openings }) => openings.length > 0);
    assert.equal(others.length, 0);
    near(area(gable!), 5.8 * 3 + 5.8);
    near(dot(areaVector(gable!.openings[0]!.outline), gable!.normal), Math.SQRT2 / 2);
    // Nothing but the floor slab and the four walls is built.
    const { elements } = state.layers[0]!;
    assert.equal(elements.filter(({ kind }) => kind === "wall").length, 4);
    assert.equal(elements.some(({ kind }) => kind === "ceiling"), false);
  });

  it("turns the face of a leaning wall about its foot, with what is cut through it", () => {
    const side = { from: "hall", to: null, edge: { from: { x: 6, z: 4 }, to: { x: 6, z: 0 } } } as const;
    const lean: number = 10 * Math.PI / 180;
    const state: IEnvironmentState = build({ levels: [{ id: "low", height: 3, rooms: [HALL], walls: [{ ...side, lean: 10 }],
      openings: [{ id: "gate", kind: "passage", wall: side, fill: { type: "void", width: 1, height: 2 } }] }] });
    const [wall] = roomFaces(state, "yard/house/low/hall").filter(({ openings }) => openings.length > 0);
    near(wall!.normal.x, -Math.cos(lean));
    near(wall!.normal.y, Math.sin(lean));
    // It reaches the height of the storey, its top away from the room.
    near(Math.max(...wall!.outline.map(({ y }) => y)), 3);
    near(Math.max(...wall!.outline.map(({ x }) => x)), 5.9 + 3 * Math.tan(lean));
    near(dot(areaVector(wall!.openings[0]!.outline), wall!.normal), 2);
    // The way through it stays level.
    const id = state.layers[0]!.spaces.flatMap(({ surfaces = [] }) => surfaces).find((surface) => surface.endsWith("gate/threshold"));
    const threshold = state.patches.find(({ support }) => support.surfaceId === id);
    assert.ok(threshold!.support.boundary.every(({ y }) => Math.abs(y) < 1e-9));
  });

  it("cuts one opening through the chain of walls round a tower", () => {
    const plan = [[2, 0], [4, 0], [6, 2], [6, 4], [4, 6], [2, 6], [0, 4], [0, 2]].map(([x, z]) => ({ x: x!, z: z! }));
    const state: IEnvironmentState = build({ levels: [{ id: "low", height: 3, rooms: [{ id: "tower", outline: { type: "polygon", vertices: plan } }],
      openings: [{ id: "gap", kind: "passage", fill: { type: "void", width: 4, height: 2 },
        wall: { from: "tower", to: null, edge: { from: { x: 3, z: 0 }, to: { x: 6, z: 3 } } } }] }] });
    const { openings } = state.layers[0]!;
    assert.deepEqual(openings.map(({ id }) => id), ["low/gap", "low/gap/2", "low/gap/3"]);
    assert.equal(new Set(openings.map(({ boundary }) => boundary)).size, 3);
    const widths: number[] = openings.map(({ profile }) => {
      const xs: number[] = profile!.outline.map(({ x }) => x);
      return Math.max(...xs) - Math.min(...xs);
    });
    // The slanted wall in the middle is open from corner to corner.
    near(widths[0]!, 2 * Math.SQRT2);
    near(widths[0]! + widths[1]! + widths[2]!, 4);
    assert.equal(roomFaces(state, "yard/house/low/tower").filter((face) => face.openings.length > 0).length, 3);
  });

  it("measures by material what fills an opening", () => {
    const faces: readonly Face[] = roomFaces(build({ levels: [{ id: "low", height: 2.8, rooms: [HALL],
      openings: [{ id: "view", kind: "window", wall: { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
        sill: 1, fill: { type: "model", model: WINDOW } }] }] }), "yard/house/low/hall");
    const [opening, ...others] = faces.flatMap((face) => face.openings);
    assert.equal(others.length, 0);
    assert.deepEqual([opening!.placement, opening!.to], ["yard/house/low/view", null]);
    assert.deepEqual(opening!.fill.map(({ material }) => material), ["wood", { density: 2500 }]);
    near(opening!.fill[0]!.area, 0.36);
    near(opening!.fill[1]!.area, 0.64);
  });

  it("has no face for a space that no building encloses", () => {
    assert.deepEqual(roomFaces({ ...build({ levels: [{ id: "low", height: 3, rooms: [HALL] }] }), rooms: [] }, "yard/lawn"), []);
  });
});
