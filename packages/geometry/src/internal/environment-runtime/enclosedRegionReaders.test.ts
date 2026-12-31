import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEnclosed,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { prepareAxisAngle } from "../rotation/quaternion";
import { digestTestContent } from "../test/model/digestTestContent";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { environmentFrame } from "./environmentFrame";
import { prepareEnvironmentAir } from "./prepareEnvironmentAir";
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
  return AutoMovieGeometryEnvironment.install(registry)({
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
    assert.equal(AutoMovieGeometryEnvironment.measureRoomFacesVolume(faces.value).surfaceSquareMeters, 80 - 4 * y);
    const rooms = [{
      spaceId: "set/room", path: ["room"] as const, faces: faces.value,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 3, z: 4 } },
      openSides: graph.value.portals,
    }];
    const point = { x: 1, y: 1, z: 1 };
    const retained = AutoMovieGeometryEnvironment.prepareRoomLocator(rooms);
    assert.deepEqual(retained.at(point), { spaceId: "set/room", enclosed: !y });
    assert.deepEqual(AutoMovieGeometryEnvironment.roomOfPoint(rooms, point), retained.at(point));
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
  assert.equal(AutoMovieGeometryEnvironment.measureRoomFacesVolume(cap.map((f) => ({ ...f, openings: [] }))).surfaceSquareMeters, 1);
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
      // The centroid runs 1/3 inside the turn, so mitred stretches measure (3 - 1/3) and (4 - 1/3).
      assert.ok(Math.abs(record.volumeCubicMeters - 19 / 6) < 1e-12, String(record.volumeCubicMeters));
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
  assert.ok(Math.abs(AutoMovieGeometryEnvironment.measureRoomFacesVolume(faces.value).surfaceSquareMeters - 74) < 1e-12);
});

const squareSection = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
const duct = {
  path: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 }],
  section: squareSection, closed: false,
};

it("caps an open sweep for overlap and medium spans without adding a physical wall", () => {
  for (const closed of [false, true, false]) {
    const room = buildEnclosedRegion({
      spaceId: "duct", path: ["duct"], declarationIndex: 0,
      spec: { sweep: { ...duct, closed }, air: { medium: { scattering: 0.1, absorption: 0, anisotropy: 0 } } },
    }).record;
    assert.equal(room.enclosed, closed);
    assert.ok(Math.abs(room.volumeCubicMeters - (closed ? 20 : 0)) <= 16 * Number.EPSILON * 20);
    assert.equal(room.openSides.length, closed ? 0 : 2);
    const inside = { x: 1.5, y: 2, z: 0 };
    const outside = { x: -0.3, y: -0.4, z: 0 };
    const air = prepareEnvironmentAir({ regions: [room] });
    assert.equal(air.mediumAt(inside).spaceId, "duct");
    assert.equal(air.mediumAt(outside).spaceId, null);
    assert.ok(Math.abs(air.intervalsAlongRay(outside, inside).transmittance - 0.7788007830714049) < 1e-12);
    assert.equal(prepareSightWalls(room)(outside, inside) !== null, closed);
    const box = buildEnclosedRegion({
      spaceId: "box", path: ["box"], declarationIndex: 1,
      spec: { extrude: { base: -2, height: 8, outline: { ...hall.outline, x: -2, z: -2, width: 8 } } },
    }).record;
    for (const pair of [[room, box], [box, room]]) {
      const result = checkRegionOverlaps(pair);
      assert.equal(result.overlaps.length, 1);
      assert.ok(Math.abs(result.overlaps[0]!.sharedVolumeCubicMeters - 20) < 1e-11);
    }
  }
});

it("leaves one exterior opening after joining an open tunnel to a hall", () => {
  const content = { type: "enclosed", extrude: hall, sweep: {
    ...duct, path: [{ x: 2, y: 1.5, z: 4 }, { x: 2, y: 1.5, z: 10 }],
  } } as const;
  const { record } = buildEnclosedRegion({ spaceId: "room", path: ["room"], declarationIndex: 0, spec: content });
  assert.deepEqual(record.openSides.map((s) => s.id), ["sweep-end"]);
  assert.equal(prepareSightWalls(record)({ x: 2, y: 1.5, z: 1 }, { x: 2, y: 1.5, z: 11 }), null);
  const env = installed({
    id: "set", type: "environment", entries: [
      { type: "place", id: "room", content },
      { type: "place", id: "probe", content: { type: "enclosed", extrude: {
        height: 1, base: 1, outline: { ...hall.outline, x: 1.5, z: 7, width: 1, depth: 1 },
      } } },
    ],
  });
  const result = env.compile("set");
  assert.ok(!result.success && result.value);
  assert.equal(result.errors.length, 1);
  assert.deepEqual(result.errors[0]!.segments, ["entries", "probe"]);
  const measured = /overlaps set\/room by ([^ ]+) m³/.exec(result.errors[0]!.reason);
  assert.ok(measured && Math.abs(Number(measured[1]) - 1) <= 16 * Number.EPSILON);
  const faces = env.roomFaces({ environment: result.value, spaceId: "set/room" });
  assert.ok(faces.success);
  assert.equal(AutoMovieGeometryEnvironment.measureRoomFacesVolume(faces.value).surfaceSquareMeters, 124);
});

it("distinguishes an unknown opening boundary from measured overlap", () => {
  const { record } = buildEnclosedRegion({
    spaceId: "duct", path: ["duct"], declarationIndex: 0,
    spec: { sweep: duct, sides: [{ id: "unknown", openWidth: 1 }] },
  });
  const probe = buildEnclosedRegion({
    spaceId: "probe", path: ["probe"], declarationIndex: 1, spec: { extrude: hall },
  }).record;
  const result = checkRegionOverlaps([record, probe]);
  assert.deepEqual(result.overlaps, []);
  assert.match(result.faults[0]!.message, /Cannot measure/);
});

it("clips a panel surrounded by open space without routing through it", () => {
  const panel = [
    { x: 1, y: 0.5, z: 0 }, { x: 3, y: 0.5, z: 0 },
    { x: 3, y: 2.5, z: 0 }, { x: 1, y: 2.5, z: 0 },
  ];
  for (const outline of [panel, [...panel].reverse()]) {
    const content = { type: "enclosed", extrude: hall, sides: [{ id: "screen", edgeIndex: 0, outline }] } as const;
    const env = installed({ id: "set", type: "environment", entries: [{ type: "place", id: "room", content }] });
    const result = env.compile("set");
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    const faces = env.roomFaces({ environment: result.value, spaceId: "set/room" });
    const graph = env.routeGraph(result.value);
    assert.ok(faces.success && graph.success);
    assert.equal(AutoMovieGeometryEnvironment.measureRoomFacesVolume(faces.value).surfaceSquareMeters, 72);
    const tall = graph.value.portals.filter((p) => p.height === 3);
    assert.deepEqual(tall.map((p) => [p.frame.position.x, p.width]).sort(), [[0.5, 1], [3.5, 1]]);
    assert.ok(graph.value.portals.every((p) => p.height! <= 0.5 || p.width === 1));
    const { record } = buildEnclosedRegion({ spaceId: "room", path: ["room"], declarationIndex: 0, spec: content });
    const ray = prepareSightWalls(record);
    for (const [x, y, blocked] of [[2,1,true],[2,0.25,false],[2,2.75,false],[0.5,1,false],[3.5,1,false]] as const)
      assert.equal(ray({ x, y, z: -1 }, { x, y, z: 1 }) !== null, blocked);
  }
});

it("measures clear approach across a hinged panel and tests sight at its posed plane", () => {
  const outline = [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 3, z: 0 }, { x: 0, y: 3, z: 0 }];
  const side = { id: "leaf", edgeIndex: 0, part: ["hinge"], outline, normal: { x: 0, y: 0, z: 1 } } as const;
  for (const [angle, width] of [[0,0],[-60,2],[-90,4],[0,0]] as const) {
    const frame = environmentFrame({ x: 0, y: 0, z: 0 }, angle);
    const content = { type: "enclosed", extrude: hall, sides: [side] } as const;
    const env = installed({ id: "set", type: "environment", entries: [
      { type: "place", id: "room", content },
      { type: "place", id: "hinge", place: { turn: frame.rotation },
        content: { type: "mass", outline: { ...hall.outline, depth: 0.01 }, height: 3, finish: { color: "#444444" } } },
    ] });
    const result = env.compile("set");
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    const graph = env.routeGraph(result.value);
    const faces = env.roomFaces({ environment: result.value, spaceId: "set/room" });
    assert.ok(faces.success && graph.success);
    assert.ok(Math.abs((graph.value.portals[0]?.width ?? 0) - width) < 1e-10);
    const wall = faces.value.find((f) => f.id === "room/walls/0")!;
    assert.ok(Math.abs(wall.normal.z - (4 - width) / 4) < 1e-10);
    const { record } = buildEnclosedRegion({
      spaceId: "room", path: ["room"], declarationIndex: 0, spec: content, resolvePart: () => frame,
    });
    const ray = prepareSightWalls(record);
    assert.equal(ray({ x: 1, y: 1, z: -1 }, { x: 1, y: 1, z: 0.5 }) !== null, angle === 0);
    assert.equal(ray({ x: 1, y: 1, z: -1 }, { x: 1, y: 1, z: 3 }) !== null, angle !== -90);
  }
});

it("reports an ambiguous or warped panel without removing independent walls", () => {
  const outline = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 1 }, { x: 2, y: 3, z: 1 }, { x: 0, y: 3, z: 0 }];
  for (const side of [{ id: "unknown", outline },
    { id: "warped", edgeIndex: 0, outline: [...outline.slice(0, 3), { x: 0, y: 3, z: 1 }] }]) {
    const { faults, record } = buildEnclosedRegion({
      spaceId: "room", path: ["room"], declarationIndex: 0, spec: { extrude: hall, sides: [side] },
    });
    assert.equal(faults.length, 1);
    assert.equal(record.faces.filter((f) => f.kind === "wall").length, 4);
  }
});
