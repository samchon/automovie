import type {
  IAutoMovieEnvironmentPlace, IAutoMovieEnvironmentRoomFace, IAutoMovieModelPart, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { measureFaceArea3d } from "./measureFaceArea3d";
import { placedModelPath } from "./placedModelPath";
import { planLinkRoute } from "./planLinkRoute";
import { prepareRoomFaces } from "./prepareRoomFaces";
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

function build(body: Body, place: IAutoMovieEnvironmentPlace = {}, tell: (fault: EnvironmentFault) => void = (fault) => assert.fail(fault)): IEnvironmentState {
  const models: IEnvironmentInput["models"] = { next: new Map() };
  pathNode(models, placedModelPath("house", WINDOW)).value = windowModel();
  return environmentLayout({ scope: [], models, source: { type: "environment", id: "yard", entries: [{ type: "place", id: "house", place,
    content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff", material: "stone" }, ...body } }] } },
    digestTestContent, tell);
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
  it("binds a parent installation only to its own opening and both route directions", () => {
    const key = "yard/wing%2Fa/house/low/door";
    const installations = new Map<string, readonly string[]>([[key, ["left", "right"]], ["yard/b/house/low/door", []]]);
    for (const [wing, joints] of [["wing/a", ["left", "right"]], ["b", []], ["c", null]] as const) {
      const state = environmentLayout({ scope: [], models: { next: new Map() },
        source: { type: "environment", id: "layout", entries: [{ type: "place", id: "house", place: {},
          content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
            levels: [{ id: "low", height: 3, rooms: [HALL, DEN], openings: [{
              id: "door", kind: "door", wall: { from: "hall", to: "den" }, fill: { type: "void", width: 0.9, height: 2 },
            }] }],
          } }] } }, digestTestContent, (fault) => assert.fail(fault), false, { id: "yard", path: [wing], installations });
      const placement = wing === "wing/a" ? key : wing === "b" ? "yard/b/house/low/door" : null;
      const openings = state.rooms.flatMap((room) => room.faces.flatMap((face) => face.openings));
      assert.deepEqual(openings.map((o) => o.placement), [placement, placement]);
      const layer = state.layers[0]!;
      assert.equal(layer.openings[0]!.fill, joints ? "low/door" : null);
      assert.deepEqual(layer.connectors[0]!.elements, joints ? ["low/door"] : []);
      assert.equal(layer.elements.filter((e) => e.id === "low/door").length, Number(!!joints));
      const fixture = pathNode(state.fixtures, ["house", "low", "door"]).value!;
      assert.deepEqual(fixture.jointIds, joints ?? []);
      assert.deepEqual(state.links.map((link) => link.fixtureId), joints?.length ? [key, key] : [null, null]);
      assert.equal(state.anchors.filter((anchor) => anchor.path.at(-1) === "door").length, 1);
      assert.equal(state.drawings.filter((drawing) => drawing.placement === fixture.id).length, 0);
    }
  });

  it("keeps a releasable panel closed in the room at rest", () => {
    const state = build({ levels: [{ id: "low", height: 3, rooms: [HALL], walls: [{
      from: "hall", to: null, edge: { from: { x: 6, z: 0 }, to: { x: 0, z: 0 } },
      releases: [{ id: "panel", densityKgPerM3: 2000, outline: [
        { x: 1, y: 0.5 }, { x: 2, y: 0.5 }, { x: 2, y: 1.5 }, { x: 1, y: 1.5 },
      ] }],
    }] }] });
    assert.equal(state.drawings.filter((d) => d.placement.endsWith("/releases/panel")).length, 1);
    assert.equal(state.rooms[0]!.faces.flatMap((face) => face.openings).length, 0);
  });

  it("indexes room faces once across separated rooms", () => {
    for (const count of [8, 16]) {
      const rooms = Array.from({ length: count }, (_, i) => ({ id: String(i), outline: { ...HALL.outline, x: i * 8 } }));
      const state = build({ levels: [{ id: "low", height: 3, rooms }] });
      let visits = 0;
      const indexed = state.rooms.map((room) => ({ ...room, get spaceId() { ++visits; return room.spaceId; } }));
      const read = prepareRoomFaces({ ...state, rooms: indexed });
      assert.equal(visits, 0);
      for (let pass = 0; pass < 2; ++pass)
        for (const room of state.rooms) encloses(read(room.spaceId), 5.8 * 3.8 * 3);
      assert.ok(visits <= count);
      visits = 0;
      for (const room of state.rooms) assert.ok(indexed.find((r) => r.spaceId === room.spaceId));
      assert.ok(visits > count);
    }
  });

  it("trims hidden chords at a named shared arc without losing the floor or window", () => {
    const from = { x: 4, z: 0 }, to = { x: 4, z: 6 };
    const a = { x: 0, z: 0 }, b = { x: 0, z: 6 }, c = { x: 9, z: 0 }, d = { x: 9, z: 6 };
    const line = (from: typeof a, to: typeof a) => ({ type: "line" as const, from, to });
    for (const bow of [0, 1, 0.5, -1]) {
      const faults: EnvironmentFault[] = [];
      const wall = { from: "west", to: "east", edge: "partition" };
      const state = build({ levels: [{ id: "floor", height: 3, edges: {
        partition: bow ? { type: "arc", from, through: { x: 4 + bow, z: 3 }, to } : line(from, to),
        south: line(a, from), north: line(to, b), west: line(b, a),
        front: line(from, c), east: line(c, d), back: line(d, to),
      }, rooms: [
        { id: "west", outline: { type: "edges", edges: [
          { edge: "south" }, { edge: "partition" }, { edge: "north" }, { edge: "west" },
        ] } },
        { id: "east", outline: { type: "edges", edges: [
          { edge: "front" }, { edge: "east" }, { edge: "back" }, { edge: "partition", reverse: true },
        ] } },
      ], walls: [{ ...wall, finish: { color: "#875624", material: "wood" } }],
      openings: [{ id: "view", kind: "window", sill: 1, fill: { type: "void", width: 1, height: 1 },
        wall: bow === 0.5 ? { ...wall, from: "east", to: "west" } : wall, along: { offset: 0 } }],
      }] }, {}, (fault) => faults.push(fault));
      assert.deepEqual(faults.map((f) => f.message), [], String(bow));
      const view = state.anchors.find(({ path }) => path.at(-1) === "view")!.frame;
      near(view.position.x, 4 + bow);
      near(view.position.z, 3);
      const q = view.rotation;
      near(2 * (q.x * q.z + q.w * q.y), bow === 0.5 ? -1 : 1);
      for (const side of ["east", "west"]) {
        const faces = roomFaces(state, "yard/house/floor/" + side);
        const shared = faces.filter((face) => face.behind !== null);
        assert.ok(shared.every((face) => face.material === "wood"));
        assert.ok(shared.some((face) => face.openings.length));
        const floors = faces.filter((face) => face.kind === "floor");
        assert.equal(floors.length, 1);
        assert.ok(area(floors[0]!) > 15);
        encloses(faces, area(floors[0]!) * 3);
      }
    }
  });

  it("distinguishes partial storey wall contact from penetration at local scale", () => {
    for (const scale of [0.1, 1, 10]) for (const x of [4.2, 4.15, 4.2 - 1e-7, 4.2 + 1e-7]) {
      const faults: EnvironmentFault[] = [];
      const levels = [0, x].map((left, i) => ({
        id: i ? "gallery" : "hall", elevation: i * 1.5 * scale, height: (i ? 2 : 5) * scale,
        rooms: [{ id: "bay", outline: { ...HALL.outline, x: left * scale, width: 4 * scale, depth: 4 * scale } }],
      }));
      build({ wallThickness: 0.2 * scale, slabThickness: 0.1 * scale, levels }, {}, (fault) => faults.push(fault));
      assert.equal(faults.length, Number(x < 4.2), JSON.stringify({ scale, x, faults }));
      if (x < 4.2) assert.match(faults[0]!.message, /overlap/);
    }
  });

  it("checks the underside of a floor against a lower wing roof", () => {
    for (const elevation of [3.15, 3.2, 3.25]) {
      const faults: EnvironmentFault[] = [];
      build({ levels: [
        { id: "low", height: 3, open: true, rooms: [HALL] },
        { id: "high", height: 2, elevation, rooms: [HALL] },
      ], roofs: [{ id: "eaves", height: 3, thickness: 0.1, outline: HALL.outline, slopes: { "+x": 0 } }] },
      {}, (fault) => faults.push(fault));
      assert.equal(faults.length, Number(elevation < 3.2));
      if (elevation < 3.2) assert.match(faults[0]!.message, /overlap/);
    }
  });

  it("grades the footprint of both lowest wings and leaves ground under an elevated one", () => {
    const finish = { color: "#778866" };
    const state = environmentLayout({ scope: [], models: { next: new Map() },
      source: { type: "environment", id: "yard", entries: [
        { type: "place", id: "house", place: {}, content: {
          type: "building", finish, wallThickness: 0.2, slabThickness: 0.1,
          levels: [1, 5, 9].map((x, i) => ({ id: String(i), height: 3, elevation: i === 2 ? 1.5 : 0,
            rooms: [{ id: "bay", outline: { ...HALL.outline, x, z: 1, width: 2, depth: 2 } }] })),
        } },
        { type: "place", id: "land", place: {}, content: {
          type: "terrain", width: 12, depth: 4, tolerance: 0.01, finish, relief: { type: "plane" },
          pads: [{ id: "pad", grade: { cut: 1, fill: 1 }, area: { type: "entry", entry: "house" }, open: true }],
        } },
      ] } }, digestTestContent, (fault) => assert.fail(fault));
    const spaceId = "yard/land";
    const ground = environmentGround(state.patches, new Set([spaceId]));
    assert.deepEqual([2, 4, 6, 10].map((x) => !!ground({ spaceId, x, z: 2 })), [false, true, false, true]);
  });

  it("checks partial storeys against solid walls and slabs", () => {
    for (const [x, overlap] of [[2, false], [8.15, true], [10, false]] as const) {
      const faults: EnvironmentFault[] = [];
      const state = build({ levels: [
        { id: "low", height: 5, rooms: [{ ...HALL, outline: { ...HALL.outline, width: 8, depth: 8 } }] },
        { id: "upper", height: 2, elevation: 1.5, rooms: [{ ...HALL, outline: { ...HALL.outline, x, z: 2, width: 2, depth: 2 } }] },
      ] }, {}, (f) => faults.push(f));
      assert.equal(state.rooms.length, 2);
      assert.equal(faults.some((f) => f.message.includes("overlap")), overlap);
    }
  });

  it("preserves room and roof area after a distant translation", () => {
    for (const at of [0, 1e9]) for (const scale of [0.1, 1, 10]) for (const reverse of [false, true]) {
      const end = at + 4 * scale;
      const vertices = [{ x: at, z: at }, { x: end, z: at }, { x: end, z: end }, { x: at, z: end }];
      if (reverse) vertices.reverse();
      const outline = { type: "polygon", vertices } as const;
      const state = build({ wallThickness: 0.2 * scale, slabThickness: 0.1 * scale,
        levels: [{ id: "low", height: 3 * scale, open: true, rooms: [{ id: "hall", outline }] }],
        roofs: [{ id: "peak", outline, slopes: { 1: 1, 3: 1 }, thickness: 0.2 * scale }] });
      const floor = roomFaces(state, "yard/house/low/hall")[0]!;
      const round = 16 * Number.EPSILON * end * scale * 4;
      assert.ok(Math.abs(measureFaceArea3d(floor.outline, floor.normal) - 3.8 * scale * 3.8 * scale) <= round);
      assert.equal(state.layers[0]!.boundaries.length, 4);
      const roof = state.layout.placements.filter((p) => p.path[1] === "roofs");
      assert.ok(Math.abs(Math.max(...roof.map((p) => p.bounds!.max.y)) - 5.2 * scale) <= 16 * Number.EPSILON * end);
    }
    const faults: EnvironmentFault[] = [];
    build({ levels: [{ id: "low", height: 3, rooms: [{ id: "zero", outline: { type: "polygon",
      vertices: [{ x: 0, z: 0 }, { x: 1, z: 1 }, { x: 2, z: 2 }] } }] }] }, {}, (f) => faults.push(f));
    assert.match(faults[0]!.message, /area/);
  });

  it("limits a threshold to the clipped aperture", () => {
    for (const reverse of [false, true]) {
      const state = build({ levels: [{ id: "low", height: 3, rooms: reverse ? [DEN, HALL] : [HALL, DEN],
        openings: [{ id: "door", kind: "passage", wall: { from: "hall", to: "den" },
          fill: { type: "void", width: 2, height: 2 },
          outline: [{ x: -0.3, y: 0 }, { x: 0.3, y: 0 }, { x: 0.3, y: 2 }, { x: -0.3, y: 2 }] }] }] });
      assert.equal(state.links.length, 2);
      for (const link of state.links) near(link.sections[0]!.width, 0.6);
      for (const portal of state.portals) near(portal.width, 0.6);
      for (const width of [0.5, 0.7]) {
        const result = planLinkRoute({ graph: { portals: state.portals, links: state.links },
          from: state.links[0]!.from, to: state.links[0]!.to,
          body: { shapes: [{ id: "load", kind: "box", material: "wood", halfExtents: { x: width / 2, y: 0.9, z: width / 2 },
            transform: { position: { x: 0, y: 0.9, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
            contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.4, step: 0.2, gap: 0.2 } });
        assert.equal(result.success, width < 0.6);
      }
      const zs = state.patches.find((p) => p.support.surfaceId.endsWith("/threshold"))!.support.boundary.map((p) => p.z);
      near(Math.max(...zs) - Math.min(...zs), 0.6);
    }
  });

  it("measures missing masonry between the corners of a notched opening", () => {
    const faults: EnvironmentFault[] = [];
    const wall = { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 0, z: 4 } } };
    const state = build({ levels: [{ id: "low", height: 3, rooms: [HALL],
      walls: [{ ...wall, outline: [[0, 0], [4, 0], [4, 3], [2.5, 3], [2.5, 1], [1.5, 1], [1.5, 3], [0, 3]].map(([x, y]) => ({ x: x!, y: y! })) }],
      openings: [{ id: "gap", kind: "passage", wall, fill: { type: "void", width: 2, height: 2 } }] }] }, {}, (f) => faults.push(f));
    assert.match(faults[0]!.message, /1 m²/);
    near(state.portals[0]!.width, 0.5);
  });

  it("distinguishes open sky from a covered upper room", () => {
    const outline = { ...HALL.outline, width: 8, depth: 6 };
    for (const open of [true, false]) for (const covered of [false, true]) {
      const state = build({ levels: [{ id: "low", open, height: 3, rooms: [{ ...HALL, outline }] }],
        roofs: covered ? [{ id: "top", outline, thickness: 0.2, slopes: { "+x": 1, "-x": 1 } }] : [] });
      const room = state.rooms[0]!;
      const faces = roomFaces(state, room.spaceId);
      assert.equal(faces.filter((f) => f.kind === "ceiling").length, open ? covered ? 2 : 0 : 1);
      const openSides = room.openSides;
      assert.equal(Array.isArray(openSides) && openSides.length > 0, open && !covered);
      if (open && covered) {
        encloses(faces, 7.8 * 5.8 * (3.1 + 7) / 2);
        assert.ok(AutoMovieGeometryEnvironment.roomOfPoint([{ spaceId: room.spaceId, path: ["house", "low", "hall"],
          bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 8, y: 7, z: 6 } }, faces }], { x: 4, y: 5, z: 3 }));
      }
    }
  });

  it("keeps the gable window clear beneath a roof", () => {
    const wall = { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } };
    const state = build({ levels: [{ id: "low", height: 3, open: true, rooms: [HALL],
      walls: [{ ...wall, outline: [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 3 }, { x: 3, y: 5 }, { x: 0, y: 3 }] }],
      openings: [{ id: "rose", kind: "window", wall, sill: 3.5, fill: { type: "void", width: 1, height: 1 },
        outline: Array.from({ length: 8 }, (_, i) => ({ x: 0.5 * Math.cos(i * Math.PI / 4), y: 0.5 * Math.sin(i * Math.PI / 4) })) }] }],
      roofs: [{ id: "top", outline: { ...HALL.outline, z: -0.2, depth: 4.4 }, thickness: 0.2, slopes: { "+x": 2 / 3, "-x": 2 / 3 } }] });
    assert.equal(state.layout.placements.filter((p) => p.path[1] === "roofs" && p.bounds!.min.z <= 0 && p.bounds!.max.z >= 0 &&
      p.bounds!.min.x <= 3 && p.bounds!.max.x >= 3 && p.bounds!.min.y < 4 && p.bounds!.max.y >= 4 &&
      state.layers[0]!.elements.some((e) => e.id === p.path.slice(1).join("/") && e.kind === "wall")).length, 0);
    assert.equal(roomFaces(state, "yard/house/low/hall").flatMap((f) => f.openings).length, 1);
  });

  it("excludes a collapsed room from walkable floor", () => {
    for (const width of [0.4, 0.6, 0.8]) {
      const faults: EnvironmentFault[] = [];
      const state = build({ wallThickness: 0.6, levels: [{ id: "low", height: 3, rooms: [
        { id: "thin", outline: { ...HALL.outline, width } }, DEN] }] }, {}, (f) => faults.push(f));
      assert.equal(state.patches.some((p) => p.support.spaceId.endsWith("/thin")), width > 0.6);
      assert.ok(state.patches.some((p) => p.support.spaceId.endsWith("/den")));
      assert.equal(faults.length > 0, width <= 0.6);
    }
  });

  it("retains both rooms beside a collapsed neck", () => {
    const vertices = [[0, 0], [3, 0], [3, 1.8], [5, 1.8], [5, 0], [8, 0],
      [8, 4], [5, 4], [5, 2.2], [3, 2.2], [3, 4], [0, 4]].map(([x, z]) => ({ x: x!, z: z! }));
    const faults: EnvironmentFault[] = [];
    const state = build({ wallThickness: 0.6, levels: [{ id: "low", height: 3,
      rooms: [{ id: "hall", outline: { type: "polygon", vertices } }] }] }, {}, (f) => faults.push(f));
    const spaceId = "yard/house/low/hall";
    const ground = environmentGround(state.patches, new Set([spaceId]));
    assert.deepEqual([1, 4, 7].map((x) => !!ground({ spaceId, x, z: 2 })), [true, false, true]);
    assert.ok(faults.some((f) => f.segments.includes("hall")));
  });

  it("limits both ends of a shared passage to the adjoining room", () => {
    for (const align of ["start", "end"] as const) {
      const state = build({ levels: [{ id: "low", height: 3, rooms: [HALL, DEN], openings: [
        { id: "door", kind: "passage", wall: { from: "hall", to: "den" }, along: { align },
          fill: { type: "void", width: 1, height: 2 } },
      ] }] });
      for (const portal of state.portals) near(portal.width, 0.9);
      assert.equal(state.links.length, 2);
      for (const link of state.links) near(link.sections[0]!.width, 0.9);
    }
  });

  it("measures wood only inside each opening fragment", () => {
    for (const split of [3, 2.8, 3]) {
      const rooms = [0, 1].map((i) => ({ id: String(i), outline: { type: "polygon" as const,
        vertices: [{ x: 0, z: 4 }, { x: split, z: 4 }, { x: 6, z: 4 }, { x: 6, z: 8 * i }, { x: 0, z: 8 * i }] } }));
      const state = build({ levels: [{ id: "low", height: 3, rooms, openings: [{ id: "view", kind: "window",
        wall: { from: "0", to: "1", edge: { from: { x: 0, z: 4 }, to: { x: 6, z: 4 } } },
        sill: 1, fill: { type: "model", model: WINDOW } }] }] });
      for (const { spaceId } of state.rooms) {
        const fragments = roomFaces(state, spaceId).flatMap((f) => f.openings);
        assert.equal(fragments.length, 2);
        near(fragments.reduce((sum, o) => sum + o.fill[0]!.area, 0), 0.36);
        near(fragments.reduce((sum, o) => sum + o.fill[1]!.area, 0), 0.64);
        if (split === 3) for (const o of fragments) near(o.fill[0]!.area, 0.18);
      }
    }
  });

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

  it("answers for a region that no building encloses", () => {
    const faults: EnvironmentFault[] = [];
    // 5 m cube enclosed region (no building!) + nested inner booth + open-sided tent + overlapping annex.
    const state = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "camp",
          entries: [
            {
              type: "place",
              id: "vault",
              place: {},
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 5, depth: 5 },
                  height: 5,
                  floor: { color: "#888888", material: "stone" },
                  wall: { color: "#aaaaaa", material: "wood" },
                  ceiling: { color: "#cccccc", material: "stone" },
                },
              },
            },
            {
              type: "place",
              id: "booth",
              place: {},
              content: {
                type: "enclosed",
                inside: ["vault"],
                extrude: {
                  outline: { type: "rectangle", x: 1, z: 1, width: 2, depth: 2 },
                  height: 2.5,
                  floor: { color: "#888888", material: "wood" },
                },
              },
            },
            {
              type: "place",
              id: "tent",
              place: { offset: { x: 20, y: 0, z: 0 } },
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 3, depth: 3 },
                  height: 2.2,
                  wall: { color: "#ddccaa", material: "fabric" },
                },
                sides: [{ id: "flap", edgeIndex: 0, openWidth: 0.4 }],
              },
            },
            {
              type: "place",
              id: "annexA",
              place: { offset: { x: 40, y: 0, z: 0 } },
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 2 },
                  height: 3,
                },
              },
            },
            {
              type: "place",
              id: "annexB",
              place: { offset: { x: 43, y: 0, z: 0 } },
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 2 },
                  height: 3,
                },
              },
            },
          ],
        },
      },
      digestTestContent,
      (f) => {
        faults.push(f);
      },
    );

    // 1. Standalone 5 m cube region answers through roomFaces and public acoustic volume/surface helper (#8812 + #8835).
    const vaultFaces = roomFaces(state, "camp/vault");
    encloses(vaultFaces, 125);
    const acoustics = AutoMovieGeometryEnvironment.measureRoomFacesVolume(vaultFaces);
    assert.equal(acoustics.enclosed, true);
    near(acoustics.volumeCubicMeters, 125, "vault volume");
    near(acoustics.surfaceSquareMeters, 150, "vault surface");

    // 2. Open side of tent stays open and is listed with exact 0.4 m width.
    const tentRegion = state.regions!.find((r) => r.spaceId === "camp/tent")!;
    const tentAcoustics = AutoMovieGeometryEnvironment.measureRoomFacesVolume(
      roomFaces(state, "camp/tent"),
      tentRegion.openSides,
    );
    assert.equal(tentAcoustics.enclosed, false);
    assert.equal(tentAcoustics.openSides.length, 1);
    assert.equal(tentAcoustics.openSides[0]!.id, "flap");
    near(tentAcoustics.openSides[0]!.width, 0.4, "tent open side width");

    // 3. Moving closing walls from 4 m to 1 m leave exactly 1.2 m at 14/15 of travel.
    const moving = buildEnclosedRegion({
      spaceId: "camp/press",
      path: ["press"],
      declarationIndex: 0,
      spec: {
        extrude: {
          outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 3 },
          height: 2.5,
        },
        sides: [
          {
            id: "sliding-walls",
            edgeIndex: 0,
            travel: { start: 4, end: 1, fraction: 14 / 15 },
          },
        ],
      },
    });
    near(moving.movingGaps["sliding-walls"]!, 1.2, "moving wall gap at 14/15");
    near(moving.record.openSides[0]!.width, 1.2, "moving wall open side");

    // 4. Swept section joined to an extruded outline removes the shared junction face
    //    and encloses the exact summed volume (4*4*3 = 48 m³ + 2*2*6 = 24 m³ = 72 m³).
    const joinedExtrudeAndSweep = buildEnclosedRegion({
      spaceId: "camp/hall-and-tunnel",
      path: ["hall-and-tunnel"],
      declarationIndex: 0,
      spec: {
        extrude: {
          outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 },
          height: 3,
        },
        sweep: {
          path: [
            { x: 2, y: 1.5, z: 4 },
            { x: 2, y: 1.5, z: 10 },
          ],
          section: [
            { x: -1, y: -1 },
            { x: 1, y: -1 },
            { x: 1, y: 1 },
            { x: -1, y: 1 },
          ],
          closed: true,
        },
      },
    });
    encloses(
      joinedExtrudeAndSweep.record.faces.map((f) => ({ ...f, openings: [] })),
      72,
    );

    // 5. Point in both outer vault and inner booth belongs to inner booth (`inside`);
    //    prepared locator prepares every room once across N=16 and 2N=32 queries (#8835).
    const descriptors = state.regions!.map((r) => ({
      spaceId: r.spaceId,
      path: r.path,
      inside: r.inside,
      bounds: r.bounds,
      faces: roomFaces(state, r.spaceId),
      openSides: r.openSides,
    }));
    for (const queries of [16, 32]) {
      let preparedCount = 0;
      const locator = AutoMovieGeometryEnvironment.prepareRoomLocator(descriptors, () => {
        ++preparedCount;
      });
      for (let q = 0; q < queries; ++q) {
        assert.equal(locator.at({ x: 2, y: 1, z: 2 })?.spaceId, "camp/booth");
        assert.equal(locator.at({ x: 4.5, y: 1, z: 4.5 })?.spaceId, "camp/vault");
      }
      assert.equal(preparedCount, descriptors.length);
      near(locator.measure("camp/vault")!.volumeCubicMeters, 125);
    }
    assert.equal(AutoMovieGeometryEnvironment.roomOfPoint(descriptors, { x: 2, y: 1, z: 2 })?.spaceId, "camp/booth");
    assert.equal(AutoMovieGeometryEnvironment.roomOfPoint(descriptors, { x: 4.5, y: 1, z: 4.5 })?.spaceId, "camp/vault");

    // 6. Undeclared overlap between annexA and annexB reports exact shared volume (1 * 2 * 3 = 6 m³)
    //    and first declared region (annexA) answers in the overlap.
    assert.equal(faults.length, 1);
    assert.ok(faults[0]!.message.includes("6 m³"), faults[0]!.message);
    assert.equal(AutoMovieGeometryEnvironment.roomOfPoint(descriptors, { x: 43.5, y: 1, z: 1 })?.spaceId, "camp/annexA");

    // 7. Work bound: spatially separated regions do 0 face comparisons at N=8 and 2N=16 (vs O(N^2) all-pairs).
    for (const n of [8, 16]) {
      const disjoint: IEnvironmentRegionRecord[] = Array.from({ length: n }, (_, idx) =>
        buildEnclosedRegion({
          spaceId: `camp/cell-${idx}`,
          path: [`cell-${idx}`],
          declarationIndex: idx,
          spec: {
            extrude: {
              outline: { type: "rectangle", x: idx * 10, z: 0, width: 2, depth: 2 },
              height: 2,
            },
          },
        }).record,
      );
      const checked = checkRegionOverlaps(disjoint);
      assert.equal(checked.faceComparisons, 0);
      assert.equal(checked.overlaps.length, 0);
      const allPairsControl = (n * (n - 1)) / 2;
      assert.ok(allPairsControl > checked.faceComparisons);
    }
  });
});
