import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { prepareHollowedMatter } from "./prepareHollowedMatter";

const hostBounds = { min: { x: -20, y: -20, z: -20 }, max: { x: 20, y: 20, z: 20 } };
const floor = { color: "#aa7744", material: "wood" } as const;
const wall = { color: "#777777", material: "stone" } as const;
const mine: IEnvironmentInput = {
  scope: [], models: { next: new Map() }, source: {
    type: "environment", id: "mine", entries: [
      { type: "place", id: "room", content: { type: "enclosed",
        extrude: { height: 2, base: 1, floor, wall,
          outline: { type: "rectangle", x: -1, z: -1, width: 2, depth: 2 } },
      } },
      { type: "place", id: "rock", content: { type: "mass",
        outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
        height: 5, finish: wall, hollows: [["room"]],
      } },
    ],
  },
};
function lay(input: IEnvironmentInput) {
  return environmentLayout(input, digestTestContent, (fault) => assert.fail(fault.message));
}

test("keeps nested gallery mouths on their own hosts and publishes each gallery once", () => {
  const input = { ...mine, source: { ...mine.source, openings: [{
    id: "shaft", kind: "mouth", hostId: "rock", from: null, to: ["room"],
    fill: { type: "void", width: 1, height: 1 },
  }] } } as const;
  const state = lay({ scope: [], models: mine.models, source: { type: "environment", id: "set", entries: [] },
    layouts: ["a", "b"].map((id, i) => ({ path: [id], input, frame: environmentFrame({ x: i * 10, y: 0, z: 0 }) })) });
  assert.equal(state.hollows?.length, 2);
  for (const [i, key] of ["a", "b"].entries()) {
    const owner = "set/" + key + "/rock";
    assert.equal(state.anchors.find((a) => a.path.join("/") === key + "/openings/shaft")?.frame.position.x, 10 * i);
    assert.ok(state.links.some((l) => l.from === owner + "/mouths/shaft"));
    const hollow: NonNullable<typeof state.hollows>[number] = state.hollows![i]!;
    assert.equal(hollow.mouths[0]!.openLoops, 1);
    assert.equal(hollow.unexpectedOpenEdges, 0);
    const ceiling = hollow.surfaces.find((surface) => surface.face.kind === "ceiling")!;
    assert.equal(ceiling.face.openings[0]!.to, owner);
    let area = 0;
    for (const { a, b, c } of ceiling.triangles)
      area += Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
    assert.ok(Math.abs(area - 3) < 1e-9);
    const interior = owner + "/hollow/room";
    assert.equal(state.layout.placements.filter((p) => p.id === interior).length, 1);
    assert.equal(state.drawings.filter((d) => d.placement === interior).length, 1);
  }
});

test("keeps the gallery floor substance through both ground readers", () => {
  const state = lay(mine);
  const ground = environmentGround(state.patches, new Set(state.layout.spaces.map((s) => s.id)));
  const direct = ground({ spaceId: "mine/room", x: 0, z: 0 })!;
  const hosted = ground({ spaceId: "mine/rock", below: 2, x: 0, z: 0 })!;
  assert.equal(hosted.height, 1);
  assert.equal(hosted.material, "wood");
  assert.deepEqual(hosted.acoustic, direct.acoustic);
  const surfaces = state.layout.spaces.find((s) => s.id === "mine/rock")!.surfaces;
  assert.ok(surfaces.includes(hosted.surfaceId));
  assert.equal(ground({ spaceId: "mine/rock", x: 0, z: 0, surfaceId: hosted.surfaceId })?.height, 1);
  assert.equal(ground({ spaceId: "mine/rock", x: 0, z: 0 })?.height, 5);
});

test("reads each sloped gallery by its published floor id", () => {
  const state = lay({ ...mine, source: { ...mine.source, entries: [{
    type: "place", id: "duct", content: { type: "enclosed", sweep: {
      path: [{ x: 0, y: 0, z: 0 }, { x: 10, y: 2, z: 0 }], closed: false, finish: wall,
      section: [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.3 }, { x: -1, y: 0.3 }],
    } },
  }] } });
  const space = state.layout.spaces[0]!;
  const ground = environmentGround(state.patches, new Set([space.id]));
  const height = (x: number) => ground({ spaceId: space.id, surfaceId: space.surfaces[0], x, z: 0 })!.height;
  assert.ok(Math.abs(height(7) - height(2) - 1) < 1e-12);
  assert.ok(state.patches[0]!.headroom! < 0.4);
  assert.equal(state.layout.placements.filter((p) => p.id === space.id).length, 1);
});

test("cuts a turned cavity in a translated concave host", () => {
  const turn = prepareAxisAngle({ x: 0, y: 0, z: 1 })(45);
  const state = lay({ ...mine, source: { ...mine.source, frame: environmentFrame({ x: 10, y: 0, z: 0 }),
    entries: [
      { type: "place", id: "room", place: { offset: { x: 0, y: 3, z: 0 }, turn },
        content: { type: "enclosed", extrude: { height: 2, base: -1, floor,
          outline: { type: "rectangle", x: -2, z: -0.5, width: 4, depth: 1 } } } },
      { type: "place", id: "rock", content: { type: "mass", height: 6, finish: wall, hollows: [["room"]],
        outline: { type: "polygon", vertices: [
          { x: -4, z: -4 }, { x: 4, z: -4 }, { x: 4, z: 1 },
          { x: 1, z: 1 }, { x: 1, z: 4 }, { x: -4, z: 4 },
        ] } } },
    ] } });
  let volume = 0;
  for (const { entryId, geometry } of state.collisions) {
    if (entryId !== "mine/rock/facade") continue;
    if (geometry.kind === "hull") volume += solidHullMass(buildPhysicalHullFaces(geometry.points))!.volume;
    else {
      assert.equal(geometry.kind, "box");
      const { x, y, z } = geometry.halfExtents;
      volume += 8 * x * y * z;
    }
  }
  assert.ok(Math.abs(volume - (55 * 6 - 8)) < 1e-9, String(volume));
});

test("keeps gallery relief fixed under a rigid move", () => {
  const sample = (x: number, angle: number, amplitude: number) => {
    const frame = environmentFrame({ x, y: 0, z: 0.25 * x }, angle);
    const region = buildEnclosedRegion({ frame, declarationIndex: 0, path: ["g"], spaceId: "g",
      spec: { extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 }, height: 2 } } }).record;
    const hm = prepareHollowedMatter({ regions: [region], hostBounds, hostId: "set",
      roughnessBySpaceId: new Map([["g", { floor: { amplitude, wavelength: 1 } }]]) });
    const probe = preparePoint(frame)({ x: 0.75, y: 1, z: 1 });
    assert.equal(hm.floorAt(probe)?.height, 0);
    return hm.floorLayers[0]!.triangles.flatMap((t) => [t.a, t.b, t.c]).map(preparePoint(inverse(frame)));
  };
  const reference = sample(0, 0, 0.02);
  assert.ok(Math.max(...reference.map((p) => Math.abs(p.y))) >= 0.0199);
  for (const p of reference) if (p.x === 0 || p.z === 0 || p.x === 2 || p.z === 2) assert.equal(p.y, 0);
  const moved = sample(1, 37, 0.02);
  assert.equal(moved.length, reference.length);
  reference.forEach((p: IAutoMovieVector3, i: number) => assert.ok(Math.abs(p.y - moved[i]!.y) < 1e-12));
  assert.deepEqual(sample(0, 0, 0.02), reference);
  assert.ok(sample(0, 0, 0).every((p) => p.y === 0));
});

test("measures gallery seams and local separation on demand", () => {
  const make = (id: string, width: number, depth: number, base: number) =>
    buildEnclosedRegion({ spaceId: id, path: [id], declarationIndex: 0, spec: {
      extrude: { base, height: 1, outline: { type: "rectangle", x: -width / 2, z: -depth / 2, width, depth } },
    } }).record;
  const regions = [make("a", 8, 1, 0), make("b", 1, 8, 0.25), make("c", 1, 1, 12)];
  const result = prepareHollowedMatter({ hostId: "rock", hostBounds, regions });
  assert.equal(result.separations.length, 3);
  assert.equal(result.separations[0]!.thicknessMeters, 0);
  const gallery = buildEnclosedRegion({ spaceId: "g", path: ["g"], declarationIndex: 0, spec: {
    extrude: { height: 3, outline: { type: "polygon",
      vertices: [{ x: -3, z: -3 }, { x: 3, z: -3 }, { x: 3, z: 3 }, { x: -3, z: 3 }],
      holes: [[{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }]],
    } }, sides: [{ id: "gap", edgeIndex: 0, openWidth: 1 }],
  } }).record;
  const holed = prepareHollowedMatter({ hostId: "rock", hostBounds, regions: [gallery],
    mouths: ["one", "two"].map((id) => ({ id, spaceId: "g", center: { x: 0, y: 1.5, z: -3 }, radius: 2 })) });
  assert.equal(holed.floorAt({ x: 0, y: 1, z: 0 }), null);
  assert.equal(holed.mouths.reduce((sum, m) => sum + m.openLoops, 0), 1);
});

type Corner = readonly [x: number, y: number, z: number];

/** A region whose only face is one triangle, with every length multiplied by `scale`. */
function shard(id: string, kind: "wall" | "floor", scale: number, corners: readonly Corner[]): IEnvironmentRegionRecord {
  const outline = corners.map(([x, y, z]) => ({ x: x * scale, y: y * scale, z: z * scale }));
  const [xs, ys, zs] = [outline.map((p) => p.x), outline.map((p) => p.y), outline.map((p) => p.z)];
  return {
    spaceId: id, path: [id], inside: null, declarationIndex: 0, frame: environmentFrame(),
    bounds: {
      min: { x: Math.min(...xs), y: Math.min(...ys), z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: Math.max(...ys), z: Math.max(...zs) },
    },
    faces: [{ id: "face", kind, outline, holes: [], openings: [], normal: { x: 0, y: 1, z: 0 }, material: null, behind: null }],
    openSides: [], enclosed: false, volumeCubicMeters: 0, surfaceSquareMeters: 0,
  };
}
function hollow(scale: number, ...regions: IEnvironmentRegionRecord[]) {
  const reach = 20 * scale;
  return prepareHollowedMatter({ regions, hostId: "rock", hostBounds: {
    min: { x: -reach, y: -reach, z: -reach }, max: { x: reach, y: reach, z: reach },
  } });
}
const SCALES: readonly number[] = [1, powerOfTwo(300), powerOfTwo(-300)];

test("measures one separation at every size of its triangles", () => {
  const face: readonly Corner[] = [[0, 0, 0], [4, 0, 0], [0, 0, 4]];
  const cases: readonly { a: readonly Corner[]; b: readonly Corner[]; distance: number; at: Corner }[] = [
    // A corner above the inside of a face.
    { a: face, b: [[1, 3, 1], [1, 5, 1], [2, 5, 1]], distance: 3, at: [1, 1.5, 1] },
    // Two skew edges, nearer than every corner.
    { a: [[-2, 0, 0], [2, 0, 0], [0, -1, 2]], b: [[0, 1, -2], [0, 1, 2], [2, 2, 0]], distance: 1, at: [0, 0.5, 0] },
    // Equally near parallel faces keep the first corner.
    { a: face, b: [[0, 1, 0], [4, 1, 0], [0, 1, 4]], distance: 1, at: [0, 0.5, 0] },
    // An edge that passes through a face.
    { a: face, b: [[1, -1, 1], [1, 3, 1], [8, 3, 1]], distance: 0, at: [1, 0, 1] },
    // Triangles without area: a line whose first two corners coincide, and a point.
    { a: [[3, 0, 0], [2, -4, 0], [4, -4, 0]], b: [[0, 2, 0], [0, 2, 0], [6, 2, 0]], distance: 2, at: [3, 1, 0] },
    { a: face, b: [[1, 3, 1], [1, 3, 1], [1, 3, 1]], distance: 3, at: [1, 1.5, 1] },
  ];
  for (const { a, b, distance, at: [x, y, z] } of cases) for (const scale of SCALES)
    assert.deepEqual(hollow(scale, shard("a", "wall", scale, a), shard("b", "wall", scale, b)).separations, [{
      firstSpaceId: "a", secondSpaceId: "b", thicknessMeters: distance * scale,
      at: { x: x * scale, y: y * scale, z: z * scale },
    }]);
});

test("refuses a separation whose lengths cannot be represented together", () => {
  const above: readonly Corner[] = [[0, 1, 0], [1, 1, 0], [0, 1, 1]];
  const splinter = hollow(1, shard("a", "wall", 1, [[0, 0, 0], [powerOfTwo(-600), 0, 0], [0, 0, 1]]),
    shard("b", "wall", 1, above));
  assert.throws(() => splinter.separations, /cannot represent a nonzero scaled span/);
  const far = powerOfTwo(1023);
  const apart = prepareHollowedMatter({ hostId: "rock",
    hostBounds: { min: { x: -1, y: -far, z: -1 }, max: { x: 1, y: far, z: 1 } },
    regions: [-far, far].map((y, i) => shard(String(i), "wall", 1, above.map(([x, , z]): Corner => [x, y, z]))) });
  assert.throws(() => apart.separations, /differences overflow/);
});

test("reads a floor at every size and refuses an upright one", () => {
  for (const scale of SCALES) {
    // The plane y = (x + z) / 2 in both windings of a triangle without a right angle at its first corner.
    const [a, b, c]: readonly Corner[] = [[0, 0, 0], [4, 2, 0], [4, 4, 4]];
    for (const corners of [[a!, b!, c!], [a!, c!, b!]]) {
      const floor = hollow(scale, shard("f", "floor", scale, corners));
      const height = floor.floorAt({ x: 2 * scale, y: 1.5 * scale, z: scale })!.height;
      assert.ok(Math.abs(height / scale - 1.5) <= 1e-12);
      assert.equal(floor.floorAt({ x: scale, y: 1.5 * scale, z: 2 * scale }), null);
    }
    const upright = hollow(scale, shard("f", "floor", scale, [[0, 0, 0], [4, 0, 0], [4, 2, 0]]));
    assert.equal(upright.floorAt({ x: 2 * scale, y: scale, z: 0 }), null);
    // The angle at the first corner is judged, never the area.
    for (const [sine, read] of [[2e-6, true], [5e-7, false]] as const) {
      const thin = hollow(scale, shard("f", "floor", scale, [[0, 0, 0], [4, 0, 0], [4, 0, 4 * sine]]));
      assert.equal(thin.floorAt({ x: 2 * scale, y: 0, z: sine * scale })?.height ?? null, read ? 0 : null);
    }
  }
});

test("limits gallery seam candidates and defers pair measurements until requested", () => {
  for (const n of [8, 16]) {
    let visits = 0;
    let reads = 0;
    const regions = Array.from({ length: n }, (_, i) => {
      const id = String(i);
      const source = buildEnclosedRegion({ declarationIndex: i, spaceId: id, path: [id], spec: {
        extrude: { height: 2, outline: { type: "rectangle", x: i * 2, z: 0, width: 1, depth: 1 } },
        sides: [{ id: "mouth", edgeIndex: 0, openWidth: 1 }],
      } }).record;
      return { ...source, get bounds() { ++reads; return source.bounds; } };
    });
    const mouths = regions.map(({ spaceId }, i) => ({
      spaceId, id: spaceId, radius: 2,
      get center() { ++visits; return { x: 2 * i + 0.5, y: 1, z: 0 }; },
    }));
    const result = prepareHollowedMatter({ regions, mouths, hostId: "ground",
      hostBounds: { min: hostBounds.min, max: { ...hostBounds.max, x: 40 } } });
    assert.equal(result.unexpectedOpenEdges, 0);
    assert.ok(visits <= 6 * n);
    const setup = reads;
    const sample = result.floorAt({ x: 0.5, y: 1, z: 0.5 })!;
    assert.equal(sample.height, 0);
    assert.ok(sample.trianglesRead <= 2);
    assert.equal(reads, setup);
    const pairs = result.separations;
    assert.equal(pairs.length, n * (n - 1) / 2);
    assert.equal(pairs[0]!.thicknessMeters, 1);
    assert.ok(reads - setup >= pairs.length);
    const complete = reads;
    assert.equal(result.separations, pairs);
    assert.equal(reads, complete);
  }
});

/**
 * Prepare regions under an optional minimum and count the pairs measured so far.
 *
 * A measurement reads the declared box of both its regions once. The other reads of
 * the preparation do not depend on the minimum.
 */
function guarded(regions: readonly IEnvironmentRegionRecord[], minThicknessMeters?: number, reach: number = 100) {
  let reads = 0;
  const prepare = (minimum?: number) => prepareHollowedMatter({ hostId: "rock",
    hostBounds: { min: { x: -reach, y: -reach, z: -reach }, max: { x: reach, y: reach, z: reach } },
    regions: regions.map((region) => ({ ...region, get bounds() { ++reads; return region.bounds; } })),
    minThicknessMeters: minimum });
  prepare();
  const setup = reads;
  reads = 0;
  const matter = prepare(minThicknessMeters);
  return { matter, pairs: () => (reads - setup) / 2 };
}

test("measures before the table is read only the pairs that a minimum could refuse", () => {
  for (const n of [8, 16]) {
    const regions = Array.from({ length: n }, (_, i) => buildEnclosedRegion({
      declarationIndex: i, spaceId: String(i), path: [String(i)],
      spec: { extrude: { height: 2, outline: { type: "rectangle", x: i * 2, z: 0, width: 1, depth: 1 } } },
    }).record);
    const all = n * (n - 1) / 2;
    const free = guarded(regions);
    assert.equal(free.pairs(), 0);
    const rows = free.matter.separations;
    assert.equal(free.pairs(), all);
    // Galleries k places apart leave 2k - 1 metres of rock.
    assert.deepEqual(rows.map((row) => [row.firstSpaceId, row.secondSpaceId, row.thicknessMeters]),
      regions.flatMap((_, i) => regions.slice(i + 1).map((__, k) => [String(i), String(i + 1 + k), 2 * k + 1])));
    // No pair, the neighbours alone, and every pair is in doubt.
    for (const [minimum, early] of [[0.5, 0], [1.5, n - 1], [50, all]] as const) {
      const { matter, pairs } = guarded(regions, minimum);
      assert.equal(pairs(), early);
      const thin = rows.filter((row) => row.thicknessMeters < minimum);
      assert.equal(thin.length, early);
      assert.deepEqual(matter.faults.map((fault) => [fault.segments, fault.measured]),
        thin.map((row) => [["hollows", row.firstSpaceId, row.secondSpaceId], row.thicknessMeters]));
      assert.equal(matter.floorAt({ x: 0.5, y: 1, z: 0.5 })!.height, 0);
      assert.equal(pairs(), early);
      const table = matter.separations;
      assert.deepEqual(table, rows);
      assert.equal(pairs(), all);
      assert.equal(matter.separations, table);
      assert.equal(pairs(), all);
      assert.equal(matter.faults.length, early);
    }
  }
});

test("judges a minimum at the measured thickness and beside it", () => {
  const face: readonly Corner[] = [[0, 0, 0], [4, 0, 0], [0, 0, 4]];
  const above: readonly Corner[] = [[0, 1, 0], [4, 1, 0], [0, 1, 4]];
  for (const scale of SCALES) for (const [minimum, early, faults] of [
    [1 - 1e-9, 0, 0],
    [1 - Number.EPSILON / 2, 1, 0],
    [1, 1, 0],
    [1 + Number.EPSILON, 1, 1],
  ] as const) {
    const { matter, pairs } = guarded([shard("a", "wall", scale, face), shard("b", "wall", scale, above)],
      minimum * scale, 100 * scale);
    assert.equal(pairs(), early);
    assert.deepEqual(matter.faults.map((fault) => fault.measured), faults ? [scale] : []);
    assert.equal(matter.separations[0]!.thicknessMeters, scale);
    assert.equal(pairs(), 1);
  }
});

test("measures at once where the boxes of two regions cannot prove the minimum", () => {
  const room = (id: string, width: number, base: number, height: number, hole?: number) => {
    const square = (half: number) => [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }];
    return buildEnclosedRegion({ spaceId: id, path: [id], declarationIndex: 0, spec: { extrude: { base, height,
      outline: { type: "polygon", vertices: square(width / 2), ...(hole ? { holes: [square(hole / 2)] } : {}) } } } }).record;
  };
  const cases: readonly { regions: IEnvironmentRegionRecord[]; distance: number }[] = [
    // Two skew edges with their nearest points inside both.
    { regions: [shard("a", "wall", 1, [[-2, 0, 0], [2, 0, 0], [0, -1, 2]]),
      shard("b", "wall", 1, [[0, 1, -2], [0, 1, 2], [2, 2, 0]])], distance: 1 },
    // A corner across the long side of a triangle whose box holds it.
    { regions: [shard("a", "wall", 1, [[0, 0, 0], [4, 0, 0], [0, 0, 4]]),
      shard("b", "wall", 1, [[3, 0, 3], [4, 0, 3], [4, 0, 4]])], distance: Math.SQRT2 },
    // A room inside another one, two metres above its floor.
    { regions: [room("a", 10, 0, 10), room("b", 1, 2, 1)], distance: 2 },
    // A shaft in the pillar that a gallery leaves standing.
    { regions: [room("a", 6, 0, 3, 2), room("b", 1, 0, 3)], distance: 0.5 },
  ];
  for (const { regions, distance } of cases) {
    const rows = guarded(regions).matter.separations;
    assert.ok(Math.abs(rows[0]!.thicknessMeters - distance) <= 1e-12);
    for (const [minimum, faults] of [[distance * 1.25, 1], [distance, null], [distance * 0.75, 0]] as const) {
      const { matter, pairs } = guarded(regions, minimum);
      // Only the skew edges have boxes that lie as far apart as the triangles.
      assert.equal(pairs(), distance === 1 && faults === 0 ? 0 : 1);
      if (faults !== null) assert.equal(matter.faults.length, faults);
      assert.deepEqual(matter.separations, rows);
      assert.equal(pairs(), 1);
    }
  }
});

test("proves a minimum by the faces and not by the declared box", () => {
  const box = (y: number) => ({ min: { x: 0, y, z: 0 }, max: { x: 4, y: y + 1, z: 4 } });
  const wallAt = (id: string, y: number, declared: number): IEnvironmentRegionRecord =>
    ({ ...shard(id, "wall", 1, [[0, y, 0], [4, y, 0], [0, y, 4]]), bounds: box(declared) });
  // The box of b lies far away while its face is near, and the other way round.
  const near = guarded([wallAt("a", 0, 0), wallAt("b", 1, 50)], 2);
  assert.equal(near.pairs(), 1);
  assert.deepEqual(near.matter.faults.map((fault) => fault.measured), [1]);
  const far = guarded([wallAt("a", 0, 0), wallAt("b", 9, 0)], 2);
  assert.equal(far.pairs(), 0);
  assert.deepEqual(far.matter.faults, []);
  assert.equal(far.matter.separations[0]!.thicknessMeters, 9);
  // The nearest face is not the first one, so the search has to reach past the first pair.
  const [low, high] = [wallAt("b", 1, 50), wallAt("b", 9, 50)];
  const stacked = guarded([wallAt("a", 0, 0), { ...high, faces: [...high.faces, ...low.faces] }], 2);
  assert.deepEqual(stacked.matter.faults.map((fault) => fault.measured), [1]);
});

test("measures regions without a face by their boxes under a minimum", () => {
  const corners: readonly (readonly Corner[])[] = [[[0, 0, 0], [4, 0, 0], [0, 0, 4]], [[1, 3, 1], [1, 5, 1], [2, 5, 1]]];
  const [a, b] = corners.map((outline, i) => shard("ab"[i]!, "wall", 1, outline));
  const bare = (region: IEnvironmentRegionRecord): IEnvironmentRegionRecord => ({ ...region, faces: [] });
  // A face of two corners has no triangle either.
  const line = { ...b!, faces: b!.faces.map((face) => ({ ...face, outline: face.outline.slice(0, 2) })) };
  for (const regions of [[bare(a!), bare(b!)], [a!, bare(b!)], [bare(a!), b!], [a!, line]])
    for (const [minimum, faults] of [[2, []], [4, [3]]] as const) {
      const { matter, pairs } = guarded(regions, minimum);
      assert.equal(pairs(), 1);
      assert.deepEqual(matter.faults.map((fault) => fault.measured), faults);
      assert.deepEqual(matter.separations, [{ firstSpaceId: "a", secondSpaceId: "b", thicknessMeters: 3,
        at: { x: 1.5, y: 1.5, z: 1 } }]);
      assert.equal(pairs(), 1);
    }
});

test("refuses an unrepresentable pair before it returns under a minimum", () => {
  const above: readonly Corner[] = [[0, 1, 0], [1, 1, 0], [0, 1, 1]];
  const splinter = (edge: number) => [shard("a", "wall", 1, [[0, 0, 0], [edge, 0, 0], [0, 0, 1]]), shard("b", "wall", 1, above)];
  assert.throws(() => guarded(splinter(powerOfTwo(-600)), 0.5), /cannot represent a nonzero scaled span/);
  // An edge that the measurement can represent leaves the row for the first read.
  const thin = guarded(splinter(powerOfTwo(-400)), 0.5);
  assert.equal(thin.pairs(), 0);
  assert.equal(thin.matter.separations[0]!.thicknessMeters, 1);
  const most = powerOfTwo(1023);
  const ends = [-most, most].map((y, i) => shard(String(i), "wall", 1, above.map(([x, , z]): Corner => [x, y, z])));
  assert.throws(() => guarded(ends, 0.5, most), /differences overflow/);
});

test("clips the named slab and leaves its sibling intact", () => {
  const state = lay({ ...mine, source: { type: "environment", id: "wing", entries: [{
    type: "place", id: "house", content: {
      type: "building", finish: wall, wallThickness: 0.2, slabThickness: 0.1,
      levels: ["hall", "gallery", "deck"].map((id) => ({ id, height: 3, rooms: [{
        id: "bay", outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 },
      }] })),
    },
  }], openings: [{ id: "hatch", kind: "hatch", hostId: "house/gallery/bay/floor",
    from: ["house", "hall", "bay"], to: ["house", "gallery", "bay"],
    fill: { type: "void", width: 1, height: 1 } }] } });
  const ground = environmentGround(state.patches, new Set(state.layout.spaces.map((s) => s.id)));
  assert.equal(ground({ spaceId: "wing/house/gallery/bay", x: 0, z: 0.5 }), null);
  assert.ok(ground({ spaceId: "wing/house/deck/bay", x: 0, z: 0.5 }));
  const openings = state.rooms.map((r) => r.faces.find((f) => f.kind === "floor")!.openings.length);
  assert.deepEqual(openings, [0, 1, 0]);
  assert.equal(state.links.length, 0);
  const hatch = state.rooms[1]!.faces.find((f) => f.kind === "floor")!.openings[0]!;
  assert.equal(hatch.to, "wing/house/hall/bay");
});

test("opens only a bore that reaches the outside of its host", () => {
  for (const thickness of [1, 2]) {
    const faults: string[] = [];
    const state = environmentLayout({ ...mine, source: { ...mine.source, entries: [
      { type: "place", id: "room", content: { type: "enclosed",
        extrude: { height: 2, base: 1, floor, wall,
          outline: { type: "rectangle", x: -1, z: -1, width: 2, depth: 2 } },
        sides: [{ id: "way", edgeIndex: 0, openWidth: 1 }],
      } }, mine.source.entries[1]!,
    ], openings: [{ id: "exit", kind: "mouth", hostId: "rock", from: null, to: ["room"],
      host: { type: "wall", frame: environmentFrame({ x: 0, y: 2, z: -1 }), thickness },
      fill: { type: "void", width: 1, height: 2 },
    }] } }, digestTestContent, (fault) => faults.push(fault.message));
    const blocked = (x: number) => state.collisions.some(({ entryId, bounds }) =>
      entryId === "mine/rock/facade" && bounds.min.x < x && bounds.max.x > x &&
      bounds.min.z < -2.4 && bounds.max.z > -2.4 && bounds.min.y < 1.5 && bounds.max.y > 1.5);
    assert.equal(blocked(0.25), thickness === 1);
    assert.equal(blocked(0.75), true);
    assert.equal(state.links.length, thickness === 1 ? 0 : 2);
    if (thickness === 1) {
      assert.match(faults[0]!, /stops inside/);
      assert.equal(state.hollows![0]!.unexpectedOpenEdges, 4);
    } else {
      assert.deepEqual(faults, []);
      assert.equal(state.hollows![0]!.mouths[0]!.openLoops, 1);
      assert.equal(state.portals.find((p) => p.spaceId === "mine/rock")!.frame.position.z, -3);
    }
  }
});

test("keeps capped relief peaks inside a nonrectangular gallery", () => {
  const region = buildEnclosedRegion({ spaceId: "g", path: ["g"], declarationIndex: 0, spec: {
    extrude: { height: 2, outline: { type: "polygon", vertices: [
      { x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 },
      { x: 1, z: 1 }, { x: 1, z: 2 }, { x: 0, z: 2 },
    ] } },
  } }).record;
  const result = prepareHollowedMatter({ regions: [region], hostId: "mass", hostBounds,
    roughnessBySpaceId: new Map([["g", { floor: { amplitude: 0.02, wavelength: 1 / 64 } }]]) });
  assert.equal(result.faults.length, 1);
  assert.match(result.faults[0]!.message, /capped/);
  const { min, max } = result.floorLayers[0]!.bounds;
  assert.ok(min.y < -0.019999 && max.y > 0.019999);
  assert.equal(result.floorAt({ x: 0.6, y: 1, z: 0.5 })?.height, 0);
  assert.equal(result.floorAt({ x: 1.5, y: 1, z: 1.5 }), null);
});
