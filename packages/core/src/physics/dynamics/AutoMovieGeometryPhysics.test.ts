import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryPhysicalShapeOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreArticulation } from "./AutoMovieCoreArticulation";
import { nclose } from "@automovie/config";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalProfile as P,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeNearest,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMovieVector3,
  IAutoMovieVector3 as V,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it, test } from "vitest";

import { PhysicalFixtures } from "../../internal/test/engine/PhysicalFixtures";
import { PhysicalPointFixtures } from "../../internal/test/engine/PhysicalPointFixtures";
import { PhysicalTolerance } from "../../internal/test/engine/PhysicalTolerance";
import { requirePhysicalSimulationFixture } from "../../internal/test/engine/requirePhysicalSimulationFixture";

const preparePhysicalShapeNormal = AutoMovieGeometryPhysicalShapeOperations.preparePhysicalShapeNormal;
const IDENTITY: IAutoMovieRigidTransform = pose(point());

describe("preparePhysicalShapePairDistance", () => {
  it("keeps a single signed distance through capsule and box contact in either order", () => {
    const capsuleShape = capsule(0.25, 0.5);
    const boxShape = box(point(1, 1, 1), pose(point(0.125)));
    const read = Physics.preparePhysicalShapePairDistance(capsuleShape, boxShape);
    const reverse = Physics.preparePhysicalShapePairDistance(boxShape, capsuleShape);
    const parent: IAutoMovieRigidTransform = {
      position: point(3, 4, 5),
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    };
    const placed = ({ x, y, z }: IAutoMovieVector3): IAutoMovieRigidTransform => ({
      ...parent,
      position: point(3 - x, 4 - y, 5 + z),
    });
    for (const [position, distance] of [
      [point(1.5), 0.125],
      [point(1.375), 0],
      [point(1.25), -0.125],
      [point(1.3125, 0, 1.25), 0.0625],
      [point(1.25, 1.75, 1.25), 0.125],
    ] as const) {
      close(read(placed(position), parent), distance);
      close(reverse(parent, placed(position)), distance);
    }
    const collapsed = Physics.preparePhysicalShapePairDistance(
      { ...capsuleShape, halfLength: 0 },
      boxShape,
    );
    assert.equal(collapsed(placed(point(1.375)), parent), 0);
    const crossing = Physics.preparePhysicalShapePairDistance(
      { ...capsuleShape, halfLength: 1.5 },
      boxShape,
    );
    close(crossing(placed(point(0.625)), parent), -0.75);
  });

  it("reduces an existing minimum through touch and into penetration", () => {
    const shape = sphere(1);
    const readBox = Physics.preparePhysicalShapePairDistance(shape, box(point(1, 1, 1)));
    const readSphere = Physics.preparePhysicalShapePairDistance(shape, shape);
    assert.equal(readBox(IDENTITY, pose(point(4)), 0.5), 0.5);
    assert.equal(readBox(IDENTITY, pose(point(2)), 0.5), 0);
    assert.equal(readSphere(IDENTITY, pose(point(1.75)), 0), -0.25);
    assert.equal(readBox(IDENTITY, pose(point(0.75)), -0.25), -1.25);
    assert.equal(readSphere(IDENTITY, pose(point(1.75)), -1.25), -1.25);
  });

  it("retains pair clearance where squaring would overflow or underflow", () => {
    const wide = Physics.preparePhysicalShapePairDistance(sphere(1), sphere(1));
    close(wide(IDENTITY, pose(point(1e200))), 1e200, 1e185);
    const tiny = 1e-200;
    let widthReads = 0;
    const thin = box({ get x() { ++widthReads; return tiny; }, y: tiny, z: tiny });
    const narrow = Physics.preparePhysicalShapePairDistance(thin, sphere(tiny));
    assert.ok(widthReads <= 9);
    close(narrow(IDENTITY, pose(point(3 * tiny))), tiny, 1e-203);
  });
});

describe("preparePhysicalShapeSegmentDistance", () => {
  it("binds the capsule axis before later changes to its parent pose", () => {
    const parent = pose(point(0, 2));
    const shape = capsule(0.25, 1, pose(point(0, 0.5)));
    const distance = Physics.preparePhysicalShapeSegmentDistance(shape)(parent);
    parent.position.y = 20;
    const above = point(0, 4);
    const beside = point(1, 2.5);
    const centre = point(0, 2.5);
    assert.equal(distance(above, above), 0.25);
    assert.equal(distance(beside, beside, [0.125, 0.125]), 0.625);
    assert.equal(distance(centre, centre), -0.25);
    assert.equal(distance(above, above), 0.25);
  });

  it("admits raw vertices once and reuses them across placements", () => {
    const shape = hull(point(0.5, 0.5, 0.5));
    let reads = 0;
    const place = Physics.preparePhysicalShapeSegmentDistance({
      ...shape,
      get points() {
        ++reads;
        return shape.points;
      },
    });
    assert.equal(reads, 1);
    const here = place(IDENTITY);
    const raised = place(pose(point(0, 0.125)));
    const a = point(-0.25, 0.75);
    const b = point(0.25, 0.75);
    assert.equal(here(a, b, [0, 0.125]), 0.125);
    assert.equal(here(b, a), 0.25);
    assert.equal(here(point(), point()), -0.5);
    assert.equal(raised(a, b), 0.125);
    assert.equal(reads, 1);
  });

  it("reads the packed-plane field once before reversed hull crossings", () => {
    const shape = hull(point(0.5, 0.5, 0.5));
    let reads = 0;
    const place = Physics.preparePhysicalShapeSegmentDistance({
      ...shape,
      hull: {
        ...AutoMovieGeometryPhysicalHullFaces.build(shape.points),
        get flat() {
          ++reads;
          return undefined;
        },
      },
    });
    assert.equal(reads, 1);
    const distance = place(IDENTITY);
    const left = point(-0.75);
    const right = point(0.75);
    assert.equal(distance(left, right), -0.5);
    assert.equal(distance(right, left), -0.5);
    assert.equal(reads, 1);
  });
});

describe("preparePhysicalShapeNormal", () => {
  it("returns radial normals at a translated sphere and at capsule sides and caps", () => {
    const parent = {
      position: point(1, 2, 3),
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
    const radial = preparePhysicalShapeNormal(sphere(0.1))(parent);
    vector(radial(point(1.06, 1.92, 3), point(0, 1)), point(0.6, -0.8));
    const prepare = preparePhysicalShapeNormal(capsule(0.05, 0.2));
    vector(prepare(parent)(point(1, 2.1, 2.95), point(0, 1)), point(0, 0, -1));
    vector(prepare(IDENTITY)(point(0.03, 0.24), point(0, 1)), point(0.6, 0.8));
  });

  it("blends box normals smoothly across an edge and returns the hull face normal", () => {
    const half = point(0.1, 0.1, 0.1);
    const up = point(0, 1);
    const readBox = preparePhysicalShapeNormal(box(half))(IDENTITY);
    const readHull = preparePhysicalShapeNormal(hull(half))(IDENTITY);
    vector(readBox(point(0.1, 0.02, -0.03), up), point(1), 1e-6);
    vector(readHull(point(0.1, 0.02, -0.03), up), point(1), 1e-6);
    const edge = readBox(point(0.1, 0, 0.1), up);
    vector(edge, point(Math.SQRT1_2, 0, Math.SQRT1_2));
    for (const side of [point(0.1, 0, 0.099), point(0.099, 0, 0.1)]) {
      const adjacent = readBox(side, up);
      assert.ok(
        adjacent.x * edge.x + adjacent.z * edge.z >= Math.cos(Math.PI / 18),
      );
    }
  });
});

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance = 1e-12): void {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
  close(actual.z, expected.z, tolerance);
}

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function pose(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function sphere(radius: number, transform = IDENTITY): IAutoMoviePhysicalShapeSphere {
  return { kind: "sphere", id: "sphere", material: "solid", radius, transform };
}

function box(halfExtents: IAutoMovieVector3, transform = IDENTITY): IAutoMoviePhysicalShapeBox {
  return { kind: "box", id: "box", material: "solid", halfExtents, transform };
}

function capsule(
  radius: number,
  halfLength: number,
  transform = IDENTITY,
): IAutoMoviePhysicalShapeCapsule {
  return { kind: "capsule", id: "capsule", material: "solid", radius, halfLength, transform };
}

function hull(halfExtents: IAutoMovieVector3, transform = IDENTITY): IAutoMoviePhysicalShapeHull {
  return { kind: "hull", id: "hull", material: "solid", points: corners(halfExtents), transform };
}

function corners(half: IAutoMovieVector3): IAutoMovieVector3[] {
  const output: IAutoMovieVector3[] = [];
  for (const x of [-half.x, half.x])
    for (const y of [-half.y, half.y])
      for (const z of [-half.z, half.z]) output.push(point(x, y, z));
  return output;
}

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected} ± ${tolerance}, received ${actual}`,
  );
}

/** Maximum endpoint discrepancy against the brute-force distance search, metres. */
const SEGMENT_END: number = 1e-8;

describe("AutoMovieGeometryPhysics.preparePhysicalShapeNearest", (): void => {
  /**
   * A point's and a segment's readings against a convex hull are exact: a point's
   * is its signed distance, and a segment's the least of its points' readings,
   * apart, crossing, inside and on the surface.
   *
   * Scenarios:
   *
   * 1. Against a 1 x 0.4 x 0.2 m box hull, a segment 0.3 m off a face and parallel
   *    to it reads 0.3 m, a segment through the centre along the long axis reads
   *    -0.1 m at a point within 0.4 m of the centre, and a segment skew to an
   *    edge reads the 0.5 m to that edge with its normal.
   * 2. Over 60 seeded hulls of 4 to 30 points and 8000 segments drawn apart,
   *    through, inside, from a face point and along a face, the distance matches
   *    a 44-step golden-section search of brute-force point readings with both
   *    ends within 1e-8 m and never exceeds it by more than 1e-12 m, and the
   *    point reading at the returned segment point equals the distance within
   *    1e-12 m; each segment end reads its brute-force signed distance within
   *    1e-12 m, at a surface point that far from it. The point-set entry and the
   *    prepared shape agree at the first segment's endpoints on each hull.
   */
  test("a point's and a segment's readings against a convex hull are exact", (): void => {
    const still: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    };
    function hullOf(points: IAutoMovieVector3[]): IAutoMoviePhysicalShapeHull {
      return {
        id: "hull",
        material: "solid",
        transform: still,
        kind: "hull",
        points,
      };
    }
    // 1. Hand cases on a box hull.
    const half: IAutoMovieVector3 = { x: 0.5, y: 0.2, z: 0.1 };
    const box: IAutoMoviePhysicalShape = hullOf(
      [-1, 1].flatMap((x: number): IAutoMovieVector3[] =>
        [-1, 1].flatMap((y: number): IAutoMovieVector3[] =>
          [-1, 1].map(
            (z: number): IAutoMovieVector3 => ({
              x: half.x * x,
              y: half.y * y,
              z: half.z * z,
            }),
          ),
        ),
      ),
    );
    const readBox = AutoMovieGeometryPhysics.preparePhysicalShapeNearest(box);
    const parallel: IAutoMoviePhysicalShapeNearest.IResult = readBox(
      still,
      { x: -1, y: 0.5, z: 0 },
      { x: 1, y: 0.5, z: 0 },
    );
    const through: IAutoMoviePhysicalShapeNearest.IResult = readBox(
      still,
      { x: -1, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    );
    const skew: IAutoMoviePhysicalShapeNearest.IResult = readBox(
      still,
      { x: 0.8, y: 0.6, z: -1 },
      { x: 0.8, y: 0.6, z: 1 },
    );
    assert.ok(
      Math.abs(parallel.distance - 0.3) < PhysicalTolerance.ROUNDING &&
        Math.abs(through.distance + 0.1) < PhysicalTolerance.ROUNDING &&
        Math.abs(through.at.x) <= 0.4 + PhysicalTolerance.ROUNDING &&
        Math.abs(skew.distance - 0.5) < PhysicalTolerance.ROUNDING &&
        Math.abs(skew.at.z) < PhysicalTolerance.ACCUMULATED &&
        AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(skew.normal, { x: 0.6, y: 0.8, z: 0 }),
        ) < PhysicalTolerance.ACCUMULATED,
      "box hull segments",
    );

    // 2. Seeded hulls and segments against the golden-section reading.
    let seed: number = 20261115;
    function random(): number {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    }
    function scatter(scale: number): IAutoMovieVector3 {
      return {
        x: scale * (random() - 0.5),
        y: scale * (random() - 0.5),
        z: scale * (random() - 0.5),
      };
    }
    // The independent oracle reads a point against every face plane, then
    // against every face polygon and its edges, in plain arithmetic. Each
    // face's plane and directed edges are packed once per hull: the
    // golden-section search reads the oracle tens of thousands of times.
    function prepareBrute(
      hull: IAutoMoviePhysicalHullFaces.IHull,
    ): (x: number, y: number, z: number) => number {
      const faces: number = hull.faces.length;
      // Per face: normal x, y, z, offset, first edge, edge count.
      const face: Float64Array = new Float64Array(6 * faces);
      // Per edge: from x, y, z, direction x, y, z, squared length.
      const edge: Float64Array = new Float64Array(
        7 * hull.faces.reduce((sum, { loop }): number => sum + loop.length, 0),
      );
      let edges: number = 0;
      hull.faces.forEach(({ normal, offset, loop }, f: number): void => {
        face.set([normal.x, normal.y, normal.z, offset, edges, loop.length], 6 * f);
        loop.forEach((from: IAutoMovieVector3, i: number): void => {
          const to: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
          const dx: number = to.x - from.x;
          const dy: number = to.y - from.y;
          const dz: number = to.z - from.z;
          edge.set([from.x, from.y, from.z, dx, dy, dz, dx * dx + dy * dy + dz * dz], 7 * edges++);
        });
      });
      const planes: Float64Array = new Float64Array(faces);
      return (x: number, y: number, z: number): number => {
        let depth: number = -Infinity;
        for (let f: number = 0; f < faces; ++f) {
          const plane: number =
            face[6 * f]! * x + face[6 * f + 1]! * y + face[6 * f + 2]! * z - face[6 * f + 3]!;
          planes[f] = plane;
          depth = Math.max(depth, plane);
        }
        if (depth <= 0) return depth;
        let least: number = Infinity;
        for (let f: number = 0; f < faces; ++f) {
          const nx: number = face[6 * f]!;
          const ny: number = face[6 * f + 1]!;
          const nz: number = face[6 * f + 2]!;
          const first: number = face[6 * f + 4]!;
          const last: number = first + face[6 * f + 5]!;
          // The point's foot in the face plane.
          const qx: number = x - nx * planes[f]!;
          const qy: number = y - ny * planes[f]!;
          const qz: number = z - nz * planes[f]!;
          let within: boolean = true;
          for (let e: number = first; within && e < last; ++e) {
            const rx: number = qx - edge[7 * e]!;
            const ry: number = qy - edge[7 * e + 1]!;
            const rz: number = qz - edge[7 * e + 2]!;
            const dx: number = edge[7 * e + 3]!;
            const dy: number = edge[7 * e + 4]!;
            const dz: number = edge[7 * e + 5]!;
            within =
              nx * (dy * rz - dz * ry) +
                ny * (dz * rx - dx * rz) +
                nz * (dx * ry - dy * rx) >=
              0;
          }
          if (within) least = Math.min(least, Math.abs(planes[f]!));
          else
            for (let e: number = first; e < last; ++e) {
              const rx: number = x - edge[7 * e]!;
              const ry: number = y - edge[7 * e + 1]!;
              const rz: number = z - edge[7 * e + 2]!;
              const dx: number = edge[7 * e + 3]!;
              const dy: number = edge[7 * e + 4]!;
              const dz: number = edge[7 * e + 5]!;
              const t: number = Math.min(
                1,
                Math.max(0, (rx * dx + ry * dy + rz * dz) / edge[7 * e + 6]!),
              );
              const ex: number = rx - dx * t;
              const ey: number = ry - dy * t;
              const ez: number = rz - dz * t;
              least = Math.min(least, Math.sqrt(ex * ex + ey * ey + ez * ez));
            }
        }
        return least;
      };
    }
    function searched(
      brute: (x: number, y: number, z: number) => number,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): number {
      const ux: number = b.x - a.x;
      const uy: number = b.y - a.y;
      const uz: number = b.z - a.z;
      function gap(t: number): number {
        return brute(a.x + ux * t, a.y + uy * t, a.z + uz * t);
      }
      const ratio: number = (Math.sqrt(5) - 1) / 2;
      let lo: number = 0;
      let hi: number = 1;
      let c: number = hi - ratio * (hi - lo);
      let d: number = lo + ratio * (hi - lo);
      let fc: number = gap(c);
      let fd: number = gap(d);
      for (let i: number = 0; i < 44; i++)
        if (fc <= fd) {
          hi = d;
          d = c;
          fd = fc;
          c = hi - ratio * (hi - lo);
          fc = gap(c);
        } else {
          lo = c;
          c = d;
          fc = fd;
          d = lo + ratio * (hi - lo);
          fd = gap(d);
        }
      return Math.min(gap(0), gap(1), fc, fd);
    }
    let apart: number = 0;
    let above: number = 0;
    let read: number = 0;
    let off: number = 0;
    let count: number = 0;
    for (let h: number = 0; h < 60; h++) {
      const scale: number = 0.05 + 0.5 * random();
      const points: IAutoMovieVector3[] = Array.from(
        { length: 4 + (h % 27) },
        (): IAutoMovieVector3 => scatter(scale),
      );
      const hull: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryPhysicalHullFaces.build(points);
      if (!hull.faces.length) continue;
      const shape: IAutoMoviePhysicalShapeHull = { ...hullOf(points), hull };
      const readHull = AutoMovieGeometryPhysics.preparePhysicalShapeNearest(shape);
      const readPointSet = AutoMovieGeometryPhysicalHull.prepareNearest(points);
      const brute: (x: number, y: number, z: number) => number = prepareBrute(hull);
      function inner(): IAutoMovieVector3 {
        const vertex: IAutoMovieVector3 =
          hull.vertices[Math.floor(random() * hull.vertices.length)]!;
        return AutoMovieGeometryVector3.add(
          hull.centre,
          AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.subtract(vertex, hull.centre),
            random(),
          ),
        );
      }
      function onFace(
        face: IAutoMoviePhysicalHullFaces.IFace,
      ): IAutoMovieVector3 {
        const weights: number[] = face.loop.map((): number => random());
        const total: number = weights.reduce(
          (s: number, w: number): number => s + w,
          0,
        );
        return face.loop.reduce(
          (
            sum: IAutoMovieVector3,
            p: IAutoMovieVector3,
            i: number,
          ): IAutoMovieVector3 =>
            AutoMovieGeometryVector3.add(
              sum,
              AutoMovieGeometryVector3.scale(p, weights[i]! / total),
            ),
          { x: 0, y: 0, z: 0 },
        );
      }
      for (let k: number = 0; k < 134; k++) {
        const face: IAutoMoviePhysicalHullFaces.IFace =
          hull.faces[Math.floor(random() * hull.faces.length)]!;
        const kind: number = k % 5;
        const [a, b]: [IAutoMovieVector3, IAutoMovieVector3] =
          kind === 0
            ? [scatter(3 * scale), scatter(3 * scale)]
            : kind === 1
              ? [
                  inner(),
                  AutoMovieGeometryVector3.add(hull.centre, scatter(4 * scale)),
                ]
              : kind === 2
                ? [inner(), inner()]
                : kind === 3
                  ? [onFace(face), scatter(3 * scale)]
                  : [onFace(face), onFace(face)];
        const reading: IAutoMoviePhysicalShapeNearest.IResult = readHull(
          still,
          a,
          b,
        );
        const reference: number = searched(brute, a, b);
        apart = Math.max(apart, Math.abs(reading.distance - reference));
        above = Math.max(above, reading.distance - reference);
        read = Math.max(
          read,
          Math.abs(
            readHull(still, reading.at, reading.at).distance - reading.distance,
          ),
        );
        for (const p of [a, b]) {
          const near: IAutoMoviePhysicalShapeNearest.IResult = readHull(
            still,
            p,
            p,
          );
          if (k === 0) {
            const pointSet: ReturnType<typeof readPointSet> = readPointSet(p);
            off = Math.max(
              off,
              Math.abs(near.distance - pointSet.distance),
              AutoMovieGeometryVector3.distance(near.point, pointSet.point),
              AutoMovieGeometryVector3.distance(near.normal, pointSet.normal),
            );
          }
          // The point is on the surface and as far from the query as read.
          const surface: number = Math.max(
            ...hull.faces.map(
              (face: IAutoMoviePhysicalHullFaces.IFace): number =>
                AutoMovieGeometryVector3.dot(face.normal, near.point) - face.offset,
            ),
          );
          off = Math.max(
            off,
            Math.abs(near.distance - brute(p.x, p.y, p.z)),
            Math.abs(surface),
            Math.abs(
              AutoMovieGeometryVector3.length(
                AutoMovieGeometryVector3.subtract(p, near.point),
              ) - Math.abs(near.distance),
            ),
          );
        }
        count++;
      }
    }
    assert.ok(
      count >= 7900 &&
        apart <= SEGMENT_END &&
        above <= PhysicalTolerance.ROUNDING &&
        read <= PhysicalTolerance.ROUNDING,
      `hull segments match the search (${count} segments, apart ${apart}, above ${above}, read ${read})`,
    );
    assert.ok(
      off <= PhysicalTolerance.ROUNDING,
      `hull points match brute force (${off})`,
    );
  });
});

describe("AutoMovieCoreArticulation.prepareSolvePhysicalArticulationTargets", (): void => {
  /** A rotating carrier must preserve both fixed branches and every published candidate. */
  test("rotates the carrier to place the source on the unit arc", (): void => {
    const SOLVE: number = 1e-8;
    const TURN: number = 10 * SOLVE;
    type Poses = Readonly<Record<string, IAutoMovieRigidTransform>>;
    const profile: P = PhysicalPointFixtures.profile();
    const targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
      profile.segments.map(
        (
          segment: IAutoMoviePhysicalSegment,
        ): [string, IAutoMovieRigidTransform] => [
          segment.bone,
          structuredClone(segment.neutral),
        ],
      ),
    );
    const original: string = JSON.stringify(targets);
    const published: { poses: Poses; before: string }[] = [];
    const result = requirePhysicalSimulationFixture(AutoMovieCoreArticulation.prepareSolvePhysicalArticulationTargets(
      {
        profile,
        bones: ["carrier"],
      },
    )({
      targets,
      iterations: 24,
      tolerance: SOLVE,
      measure: (poses: Poses): number[] => {
        published.push({ poses, before: JSON.stringify(poses) });
        return [poses.source!.position.y - 1.5];
      },
    }));
    assert.ok(
      nclose(result.residual, 0, SOLVE),
      "endpoint reaches its original goal",
    );
    assert.ok(
      nclose(
        Math.atan2(
          result.targets.source!.position.y - 1,
          result.targets.source!.position.x,
        ),
        Math.PI / 6,
        TURN,
      ),
      "independent unit link requires exactly a thirty-degree turn",
    );
    assert.equal(JSON.stringify(targets), original);
    for (const observation of published)
      assert.equal(
        JSON.stringify(observation.poses),
        observation.before,
        "later probes and rejected backtracks cannot mutate earlier published poses",
      );
    for (const joint of profile.joints) {
      const first: IAutoMovieRigidTransform["position"] =
        AutoMovieGeometryVector3.add(
          result.targets[joint.parent]!.position,
          AutoMovieGeometryQuaternion.rotateVector(
            result.targets[joint.parent]!.rotation,
            joint.parentFrame.position,
          ),
        );
      const second: IAutoMovieRigidTransform["position"] =
        AutoMovieGeometryVector3.add(
          result.targets[joint.child]!.position,
          AutoMovieGeometryQuaternion.rotateVector(
            result.targets[joint.child]!.rotation,
            joint.childFrame.position,
          ),
        );
      assert.ok(
        nclose(
          AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(first, second),
          ),
          0,
          PhysicalTolerance.ROUNDING,
        ),
        "fixed joint anchor " + joint.id,
      );
    }
  });

  /**
   * A small geometric lever must continue improving until residual tolerance,
   * independently of the size of one improvement.
   *
   * Scenarios:
   *
   * 1. A quarter-millimetre hinge endpoint reaches its admissible target within 0.1
   *    mm.
   * 2. The original goals, fixed pivot and locked rotation axes remain unchanged.
   */
  test("reaches an admissible hinge target and keeps its goals", (): void => {
    const sphere: P = PhysicalFixtures.sphere();
    const segment: IAutoMoviePhysicalSegment = sphere.segments[0]!;
    const profile: P = {
      id: "small-lever",
      mass: 2,
      centerOfMass: { x: 0, y: 1, z: 0 },
      provenance:
        "Two equal rigid bodies joined at their common origin; an observed local point is 0.25 mm from the hinge.",
      materials: sphere.materials,
      segments: [
        { ...structuredClone(segment), bone: "root" },
        { ...structuredClone(segment), bone: "child" },
      ],
      joints: [
        {
          id: "hinge",
          parent: "root",
          child: "child",
          parentFrame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          childFrame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          axes: [
            {
              axis: "z",
              channel: "hinge.angle",
              minimum: -Math.PI / 2,
              maximum: Math.PI / 2,
              stiffness: 1,
              damping: 1,
              maximumTorque: 1,
            },
          ],
        },
      ],
    };
    const solve = AutoMovieCoreArticulation.prepareSolvePhysicalArticulationTargets({
      profile,
      bones: ["child"],
    });
    const targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
      profile.segments.map(
        (item: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [
          item.bone,
          structuredClone(item.neutral),
        ],
      ),
    );
    const initial: string = JSON.stringify(targets);
    const point: V = { x: 0.00025, y: 0, z: 0 };
    const supportPoint = AutoMovieGeometryPhysics.preparePhysicalSupportPoint(
      point,
    );
    const goal: V = {
      x: point.x * Math.cos(0.8),
      y: 1 + point.x * Math.sin(0.8),
      z: 0,
    };
    const result: IAutoMovieSolvePhysicalArticulationTargets.IResult = requirePhysicalSimulationFixture(solve({
      targets,
      iterations: 64,
      tolerance: 0.0001,
      measure: (
        poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
      ): number[] => {
        const difference: V = AutoMovieGeometryVector3.subtract(
          supportPoint(poses.child!),
          goal,
        );
        return [difference.x, difference.y, difference.z];
      },
    }));
    assert.ok(
      AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(
          supportPoint(result.targets.child!),
          goal,
        ),
      ) <= 0.0001 && result.residual <= 0.0001,
      "actual residual reaches declared tolerance",
    );
    assert.deepEqual(
      JSON.stringify(targets),
      initial,
      "borrowed goals stay intact",
    );
    assert.ok(
      AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(
            result.targets.root!.position,
            result.targets.child!.position,
          ),
        ) < PhysicalTolerance.ROUNDING &&
          Math.abs(result.targets.child!.rotation.x) < PhysicalTolerance.ROUNDING &&
          Math.abs(result.targets.child!.rotation.y) < PhysicalTolerance.ROUNDING,
      "fixed pivot and locked axes stay intact",
    );
  });
});
