import type { IAutoMovieEnvironmentEnclosed, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { evaluateDeclaredSights } from "./evaluateDeclaredSights";
import { prepareEnvironmentAir } from "./prepareEnvironmentAir";
import { regionAtPoint } from "./regionAtPoint";

const hall = {
  outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 },
  height: 3,
} as const;
const sweep = {
  path: [{ x: 2, y: 1.5, z: 4 }, { x: 2, y: 1.5, z: 10 }],
  section: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }],
};

it("locates points in a joined hall and tunnel", () => {
  for (const frame of [environmentFrame(), environmentFrame({ x: 17, y: 5, z: -3 }, 45)]) {
    const world = preparePoint(frame);
    const record = buildEnclosedRegion({
      spaceId: "hall", path: ["hall"], declarationIndex: 0, frame,
      spec: { extrude: hall, sweep, air: { medium: { scattering: 1, absorption: 0, anisotropy: 0 } } },
    }).record;
    const air = prepareEnvironmentAir({ regions: [record] });
    const descriptors = [{ spaceId: record.spaceId, path: record.path, bounds: record.bounds,
      faces: record.faces.map((f) => ({ ...f, openings: [] })) }];
    const locator = AutoMovieGeometryEnvironment.prepareRoomLocator(descriptors);
    assert.ok(Math.abs(locator.measure("hall")!.volumeCubicMeters - 72) < 1e-10);
    for (const [x, z, expected] of [[2, 8, "hall"], [0.5, 2, "hall"], [0.5, 8, null], [2, 4, "hall"]] as const) {
      const point = world({ x, y: 1.5, z });
      assert.equal(regionAtPoint([record], point)?.spaceId ?? null, expected);
      assert.equal(air.mediumAt(point).spaceId, expected);
      assert.equal(locator.at(point)?.spaceId ?? null, expected);
      assert.deepEqual(AutoMovieGeometryEnvironment.roomOfPoint(descriptors, point), locator.at(point));
    }
    const ray = air.intervalsAlongRay(world({ x: 2, y: 1.5, z: 1 }), world({ x: 2, y: 1.5, z: 9 }));
    assert.equal(ray.intervals.length, 1);
    assert.ok(Math.abs(ray.transmittance - 0.00033546262790251185) < 1e-14);
  }
});

it("keeps both arms of a concave room and excludes its pillar and notch", () => {
  const ring = (pairs: number[][]) => pairs.map(([x,z]) => ({ x: x!, z: z! }));
  const record = buildEnclosedRegion({
    spaceId: "el", path: ["el"], declarationIndex: 0,
    spec: { extrude: { height: 3, outline: { type: "polygon",
      vertices: ring([[0,0],[5,0],[5,2],[2,2],[2,5],[0,5]]),
      holes: [ring([[0.5,0.5],[1.5,0.5],[1.5,1.5],[0.5,1.5]])] } } },
  }).record;
  const regions = [{ spaceId: "el", path: record.path, bounds: record.bounds,
    faces: record.faces.map((face) => ({ ...face, openings: [] })) }];
  const locator = AutoMovieGeometryEnvironment.prepareRoomLocator(regions);
  for (const [x, z, inside] of [[4,1,true],[1,4,true],[4,4,false],[1,1,false]] as const) {
    const point = { x, y: 1, z };
    assert.equal(locator.at(point) !== null, inside);
    assert.deepEqual(locator.at(point), AutoMovieGeometryEnvironment.roomOfPoint(regions, point));
  }
});

it("excludes empty corners from rotated room overlap", () => {
  const frame = environmentFrame({ x: 13, y: 5, z: 10 }, 45);
  function room(x: number, index: number): IEnvironmentRegionRecord {
    return buildEnclosedRegion({
      spaceId: String(index), path: [String(index)], declarationIndex: index, frame,
      spec: { extrude: { height: 3, outline: { type: "rectangle", x, z: 0, width: 2, depth: 2 } } },
    }).record;
  }
  const a = room(0, 0);
  for (const x of [2, 2.1]) assert.deepEqual(checkRegionOverlaps([a, room(x, 1)]).faults, []);
  assert.deepEqual(checkRegionOverlaps([a, { ...room(0, 1), inside: a.path }]).faults, []);
  for (const n of [8, 16]) {
    const rooms = Array.from({ length: n }, (_, i) => room(i === 1 ? 1 : i * 8, i));
    let visits: number = 0;
    const result = checkRegionOverlaps(rooms, () => { ++visits; });
    assert.equal(result.overlaps.length, 1);
    assert.ok(Math.abs(result.overlaps[0]!.sharedVolumeCubicMeters - 6) < 1e-11);
    assert.deepEqual(result.faults.map((f) => f.segments), [["entries", "1"]]);
    assert.equal(visits, 1);
    assert.equal(result.faceComparisons, visits);
    assert.ok(n * (n - 1) / 2 > visits);
  }
});

it("transforms sites with their enclosed region", () => {
  const offset = { x: 10, y: 0, z: 0 };
  const override = environmentFrame({ x: 30, y: 2, z: -1 }, 90);
  for (const frame of [undefined, override, undefined]) {
    const state = environmentLayout({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "site", entries: [
        { type: "place", id: "room", place: { offset }, content: {
          type: "enclosed", frame, extrude: hall, sites: [
            { id: "pad", outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 } },
            { id: "corner", outline: { type: "polygon", vertices: [{x:0,z:0},{x:3,z:0},{x:0,z:3}] } },
          ],
        } },
        { type: "place", id: "attached", place: { on: ["room","sites","corner"] },
          content: { type: "mass", outline: { type: "rectangle", x: 0, z: 0, width: 0.5, depth: 0.5 },
            height: 1, finish: { color: "#aaaaaa" } } },
      ] },
    }, digestTestContent, (f) => assert.fail(f));
    const expected: IAutoMovieVector3 = frame ? { x: 31, y: 2, z: -2 } : { x: 11, y: 0, z: 1 };
    for (const id of ["pad", "corner", "attached"]) {
      const actual = state.anchors.find((a) => a.path.at(-1) === id)!.frame;
      for (const axis of ["x","y","z"] as const)
        assert.ok(Math.abs(actual.position[axis] - expected[axis]) < 1e-12);
      assert.deepEqual(actual.rotation, (frame ?? environmentFrame()).rotation);
    }
    assert.deepEqual(state.patches[0]!.support.boundary[0], frame?.position ?? offset);
  }
});

it("follows a closing part on an enclosed side", () => {
  const side: IAutoMovieEnvironmentEnclosed.ISide = {
    id: "panel", edgeIndex: 0, part: ["slider"],
    outline: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 3, z: 0 }, { x: 0, y: 3, z: 0 }],
    normal: { x: 0, y: 0, z: 1 },
  };
  for (const x of [0, 1, 4, 0]) {
    const faults: string[] = [];
    const state = environmentLayout({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "stage", entries: [
        { type: "place", id: "room", content: { type: "enclosed", extrude: hall, sides: [side] } },
        { type: "place", id: "slider", place: { offset: { x, y: 0, z: 0 } },
          content: { type: "mass", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 0.1 },
            height: 3, finish: { color: "#aaaaaa" } } },
      ] },
    }, digestTestContent, (f) => faults.push(f.message));
    assert.deepEqual(faults, []);
    const room = state.regions![0]!;
    assert.equal(room.openSides[0]?.width ?? 0, x);
    assert.equal(room.enclosed, x === 0);
    assert.equal(room.surfaceSquareMeters, 80 - 3 * x);
    if (x) assert.equal(room.openSides[0]!.outline![0]!.x, 0);
    assert.equal(state.portals.find((p) => p.id === "stage/room/sides/panel")?.width ?? 0, x);
    const rooms = [{...room,faces:room.faces.map((face) => ({...face,openings:[]}))}];
    const hit = AutoMovieGeometryEnvironment.prepareRoomLocator(rooms).at({x:1,y:1,z:1});
    assert.deepEqual(hit,{spaceId:"stage/room",enclosed:x === 0});
    state.anchors.push({path:["eye"],frame:environmentFrame({x:0.5,y:1,z:-1})},
      {path:["target"],frame:environmentFrame({x:0.5,y:1,z:1})});
    const [answer] = evaluateDeclaredSights({
      scope:[],models:{next:new Map()},source:{type:"environment",id:"stage",entries:[],
        sights:[{id:"through",from:["eye"],to:["target"],bound:"at-least",share:1}]},
    },state,[]);
    assert.equal(answer!.verdict,x === 0 ? "broken" : "met");
  }
});

it("clips excess widths on the authored clockwise edge and reports missing parts", () => {
  const faults: string[] = [];
  const state = environmentLayout({
    scope: [], models: { next: new Map() }, source: { type: "environment", id: "stage", entries: [
      { type: "place", id: "room", content: { type: "enclosed",
        extrude: { height: 3, outline: { type: "polygon", vertices: [{x:0,z:0},{x:0,z:2},{x:4,z:2},{x:4,z:0}] } },
        sides: [{ id: "wide", edgeIndex: 0, travel: { start: 0, end: 3, fraction: 1 } },
          { id: "panel", edgeIndex: 1, part: ["missing"] }] } },
    ] },
  }, digestTestContent, (f) => faults.push(f.message));
  const opening = state.regions![0]!.openSides[0]!;
  assert.equal(opening.width, 2);
  assert.ok(opening.outline!.every((p) => p.x === 0));
  assert.equal(faults.length, 2);
  assert.ok(faults.some((s) => s.includes("missing")));
  assert.ok(faults.some((s) => s.includes("3") && s.includes("2")));
});
