import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEnclosed,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment as Environment } from "../../environment/AutoMovieGeometryEnvironment";
import { prepareAxisAngle } from "../rotation/quaternion";
import { digestTestContent } from "../test/model/digestTestContent";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { environmentFrame } from "./environmentFrame";
import { prepareSightWalls } from "./prepareSightWalls";

const hall = {
  outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 },
  height: 3,
} as const;

function installed(source: IAutoMovieEnvironmentDeclaration) {
  const context = {
    digest: digestTestContent,
    member: () => ({ id: source.id, field: (name: keyof typeof source) => ({ value: source[name] }) }),
  };
  type Definition = { execute: (context: unknown, asked: unknown) => unknown };
  const registry = {
    register: (definition: Definition) => (_: unknown, asked: unknown) => definition.execute(context, asked),
  } as unknown as IAutoMovieCompilerRegistry;
  return Environment.install(registry)({
    run: (_: unknown, ask: (context: unknown) => unknown) => ask(context),
  } as unknown as IAutoMovieCompilerRequest);
}

it("measures overlap between tilted prisms across the crossing of their ceilings", () => {
  const cube = { base: -1, height: 2, outline: { ...hall.outline, x: -1, width: 2, depth: 2 } };
  const box = (id: string, angle: number, x: number, y = 5) => buildEnclosedRegion({
    spaceId: id, path: [id], declarationIndex: id === "first" ? 0 : 1,
    frame: { position: { x, y, z: 13 }, rotation: prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle) },
    spec: { extrude: cube },
  }).record;
  const first = box("first", 0, 10);
  const second = box("second", 45, 10);
  for (const pair of [[first, second], [second, first]]) {
    const result = checkRegionOverlaps(pair);
    assert.equal(result.overlaps.length, 1);
    assert.equal(result.overlaps[0]!.first, "first");
    assert.ok(Math.abs(result.overlaps[0]!.sharedVolumeCubicMeters - 16 * (Math.SQRT2 - 1)) < 1e-11);
    assert.ok(result.faceComparisons > 0);
  }
  assert.deepEqual(checkRegionOverlaps([first, box("second", 45, 11 + Math.SQRT2)]).faults, []);
  let count = 0;
  const gap = checkRegionOverlaps([first, box("second", 45, 11.75, 6.75)], () => { ++count; });
  assert.deepEqual(gap.faults, []);
  assert.equal(gap.faceComparisons, count);
  assert.ok(count > 0);
});

it("measures only the occupied arm of a joined hall and tunnel", () => {
  for (const frame of [environmentFrame(), environmentFrame({ x: 10, y: 2, z: -7 }, 45)]) {
    const room = buildEnclosedRegion({
      spaceId: "hall", path: ["hall"], declarationIndex: 0, frame,
      spec: { extrude: hall, sweep: {
        path: [{ x: 2, y: 1.5, z: 4 }, { x: 2, y: 1.5, z: 10 }],
        section: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }],
      } },
    }).record;
    const probe = (x: number, width: number) => buildEnclosedRegion({
      spaceId: "probe", path: ["probe"], declarationIndex: 1, frame,
      spec: { extrude: { ...hall, outline: { ...hall.outline, x, z: 6, width, depth: 2 } } },
    }).record;
    for (const width of [0.5, 1]) assert.deepEqual(checkRegionOverlaps([room, probe(0, width)]).faults, []);
    const thin = checkRegionOverlaps([room, probe(0, 1 + 1e-6)]);
    assert.ok(Math.abs(thin.overlaps[0]!.sharedVolumeCubicMeters - 4e-6) < 1e-11);
    const result = checkRegionOverlaps([room, probe(1, 2)]);
    const unit = buildEnclosedRegion({
      spaceId: "unit", path: ["unit"], declarationIndex: 1, frame,
      spec: { extrude: { height: 1, base: 1, outline: { ...hall.outline, x: 1.5, z: 7, width: 1, depth: 1 } } },
    }).record;
    const hit = checkRegionOverlaps([room, unit]);
    assert.ok(Math.abs(hit.overlaps[0]!.sharedVolumeCubicMeters - 1) < 1e-11);
    assert.deepEqual(hit.faults.map((fault) => fault.segments), [["entries", "unit"]]);
    assert.equal(result.overlaps.length, 1);
    assert.ok(Math.abs(result.overlaps[0]!.sharedVolumeCubicMeters - 8) < 1e-11);
  }
});

it("keeps repeated enclosed site landings in their own rooms through installed links", () => {
  const content: IAutoMovieEnvironmentEnclosed = {
    type: "enclosed", extrude: hall,
    sites: [{ id: "pad", outline: { ...hall.outline, width: 2, depth: 2 } }],
  };
  for (const x of [10, 17, 10]) {
    const env = installed({
      id: "set", type: "environment",
      entries: [
        { id: "left", type: "place", content },
        { id: "right", type: "place", content, place: { offset: { x, y: 0, z: 0 } } },
      ],
      links: [{ id: "walk", from: ["left", "sites", "pad"], to: ["right", "sites", "pad"], width: 1 }],
    });
    const compiled = env.compile("set");
    assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
    const graph = env.routeGraph(compiled.value);
    assert.ok(graph.success);
    assert.deepEqual(graph.value.portals.map((p) => p.spaceId), ["set/left", "set/right"]);
    for (const [id, position] of [["left", 0], ["right", x]] as const) {
      const anchor = env.anchor({ environment: compiled.value, path: [id, "sites", "pad"] });
      const floor = env.supports({ environment: compiled.value, spaceId: "set/" + id });
      assert.ok(anchor.success && floor.success);
      assert.equal(anchor.value.frame.position.x, position + 1);
      assert.equal(floor.value[0]!.boundary[0]!.x, position);
      assert.equal(graph.value.portals.find((p) => p.spaceId === "set/" + id)!.frame.position.x, position + 1);
    }
  }
});

it("reads a raised shutter through installed faces, route graph and sight findings", () => {
  for (const y of [0, 2, 3, 0]) {
    const env = installed({
      id: "set", type: "environment", entries: [
        { type: "place", id: "room", content: { type: "enclosed", extrude: hall,
          sites: [
            { id: "eye", height: 1, outline: { ...hall.outline, x: 1, z: -2, width: 2, depth: 2 } },
            { id: "target", height: 1, outline: { ...hall.outline, x: 1, z: 0, width: 2, depth: 2 } },
          ],
          sides: [{ id: "door", part: ["shutter"], edgeIndex: 0, normal: { x: 0, y: 0, z: 1 },
            outline: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 3, z: 0 }, { x: 0, y: 3, z: 0 }] }],
        } },
        { type: "place", id: "shutter", place: { offset: { x: 0, y, z: 0 } },
          content: { type: "mass", outline: { ...hall.outline, depth: 0.05 }, height: 3, finish: { color: "#444444" } } },
      ],
      sights: [
        { id: "visible", from: ["room", "sites", "eye"], to: ["room", "sites", "target"], bound: "at-least", share: 1 },
        { id: "hidden", from: ["room", "sites", "eye"], to: ["room", "sites", "target"], bound: "at-most", share: 0 },
      ],
    });
    const compiled = env.compile("set");
    assert.ok(!compiled.success && compiled.value);
    assert.deepEqual(compiled.errors.map((e) => e.segments), [["sights", y ? 1 : 0]]);
    assert.deepEqual(compiled.errors[0]!.value, y ? [1, 1, 1] : [0, 0, 0]);
    const graph = env.routeGraph(compiled.value);
    const faces = env.roomFaces({ environment: compiled.value, spaceId: "set/room" });
    assert.ok(graph.success && faces.success);
    assert.deepEqual(graph.value.portals.map((p) => [p.width, p.height]), y ? [[4, y]] : []);
    assert.equal(Environment.measureRoomFacesVolume(faces.value).surfaceSquareMeters, 80 - 4 * y);
    const rooms = [{
      spaceId: "set/room", path: ["room"] as const, faces: faces.value,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 3, z: 4 } },
      openSides: graph.value.portals,
    }];
    const point = { x: 1, y: 1, z: 1 };
    const retained = Environment.prepareRoomLocator(rooms);
    assert.deepEqual(retained.at(point), { spaceId: "set/room", enclosed: !y });
    assert.deepEqual(Environment.roomOfPoint(rooms, point), retained.at(point));
  }
});

it("keeps the cap over a pillar at the junction of a hall and a vertical sweep", () => {
  const square = (a: number, b: number) => [{ x: a, z: a }, { x: b, z: a }, { x: b, z: b }, { x: a, z: b }];
  const { record } = buildEnclosedRegion({
    spaceId: "room", path: ["room"], declarationIndex: 0,
    spec: {
      extrude: { height: 3, outline: { type: "polygon", vertices: square(0, 4), holes: [square(1.5, 2.5)] } },
      sweep: { path: [{ x: 2, y: 3, z: 2 }, { x: 2, y: 5, z: 2 }],
        section: square(-1, 1).map(({ x, z }) => ({ x, y: z })) },
    },
  });
  assert.equal(record.volumeCubicMeters, 53);
  const cap = record.faces.filter((face) => face.id.endsWith("/sweep/start"));
  assert.equal(cap.length, 1);
  assert.equal(Environment.measureRoomFacesVolume(cap.map((f) => ({ ...f, openings: [] }))).surfaceSquareMeters, 1);
});

it("preserves the bent sweep volume under section rotations and winding", () => {
  const section = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  for (const order of [section, [...section].reverse()]) {
    for (let i = 0; i < order.length; ++i) {
      const { record } = buildEnclosedRegion({
        spaceId: "room", path: ["room"], declarationIndex: 0,
        spec: { sweep: { path: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }],
          section: [...order.slice(i), ...order.slice(0, i)] } },
      });
      assert.ok(Math.abs(record.volumeCubicMeters - 2.8) < 1e-12, String(record.volumeCubicMeters));
    }
  }
});

it("leaves the sight aperture clear between the two jambs of a named cut", () => {
  const { record } = buildEnclosedRegion({
    spaceId: "room", path: ["room"], declarationIndex: 0, spec: { extrude: hall },
  });
  const opening = {
    id: "cut", to: null, placement: null,
    outline: [{ x: 1, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 3, y: 2, z: 0 }, { x: 1, y: 2, z: 0 }],
  };
  const ray = prepareSightWalls({ ...record, faces: record.faces.map((f) =>
    f.id === "room/walls/0" ? { ...f, openings: [opening] } : f) });
  for (const x of [0.5, 2, 3.5]) {
    assert.equal(ray({ x, y: 1, z: -1 }, { x, y: 1, z: 1 }), x === 2 ? null : "room/walls/0");
  }
});

it("infers a coplanar side and leaves a raised sill out of routes", () => {
  const env = installed({
    id: "set", type: "environment", entries: [{
      type: "place", id: "room", content: { type: "enclosed", extrude: hall,
        sides: [{ id: "sill", normal: { x: 0, y: 0, z: 1 }, outline: [
          { x: -1, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }, { x: 5, y: 2, z: 0 }, { x: -1, y: 1, z: 0 },
        ] }],
      },
    }],
  });
  const compiled = env.compile("set");
  assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
  const graph = env.routeGraph(compiled.value);
  const faces = env.roomFaces({ environment: compiled.value, spaceId: "set/room" });
  assert.ok(graph.success && faces.success);
  assert.equal(graph.value.portals.length, 0);
  assert.ok(Math.abs(Environment.measureRoomFacesVolume(faces.value).surfaceSquareMeters - 74) < 1e-12);
});
