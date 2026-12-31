import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieHeightRule,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieRigSolidGround,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometrySurfaceGapOperations } from "../../index";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createRandom } from "../counter-random/createRandom";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import { createSurfaceGap } from "./createSurfaceGap";
import { createSurfaceGapTriangle } from "./createSurfaceGapTriangle";
import { createSurfaceGapWorkspace } from "./createSurfaceGapWorkspace";
import { fillSurfaceGapTriangle } from "./fillSurfaceGapTriangle";
import { prepareSurfaceGap } from "./prepareSurfaceGap";
import { readSurfaceGap } from "./readSurfaceGap";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = { id: "solid", material: "wood", transform: { position: at(0, 0, 0), rotation: STILL } };
const place = (position: IAutoMovieVector3 = at(0, 0, 0), rotation: IAutoMovieQuaternion = STILL): IAutoMovieRigidTransform => ({ position, rotation });
const about = (x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.prepareAxisAngle(at(x, y, z))(degrees);
const box = (x: number, y: number, z: number): IAutoMovieRigSolid => ({ ...base, kind: "box", halfExtents: at(x, y, z) });
const sphere = (radius: number): IAutoMovieRigSolid => ({ ...base, kind: "sphere", radius });
const cylinder = (halfLength: number, radius: number): IAutoMovieRigSolid => ({ ...base, kind: "cylinder", halfLength, radius });
const points = (parts: readonly (readonly IAutoMovieVector3[])[], radius: number = 0, disc: ISurfaceGapPoints.IDisc | null = null): ISurfaceGapPoints =>
  ({ kind: "points", parts, radius, disc });

/** Boxes as one mesh of twelve triangles each. */
function mesh(boxes: readonly { readonly middle: IAutoMovieVector3; readonly half: IAutoMovieVector3 }[], closed: boolean = true): IAutoMovieRigSolidMesh {
  const positions: number[] = [], indices: number[] = [];
  for (const { middle, half } of boxes) {
    const first = positions.length / 3;
    for (let i = 0; i < 8; ++i)
      positions.push(middle.x + (i & 1 ? 1 : -1) * half.x, middle.y + (i & 2 ? 1 : -1) * half.y, middle.z + (i & 4 ? 1 : -1) * half.z);
    for (const [a, b, c, d] of [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]] as const)
      indices.push(first + a, first + b, first + c, first + a, first + c, first + d);
  }
  return { ...base, kind: "mesh", positions: Float64Array.from(positions), indices: Uint32Array.from(indices), closed };
}
const square = (size: number): IAutoMovieEnvironmentPlanPoint[] => [{ x: -size, z: -size }, { x: size, z: -size }, { x: size, z: size }, { x: -size, z: size }];
const ground = (rule: IAutoMovieHeightRule, boundary: IAutoMovieEnvironmentPlanPoint[] = square(2), holes: IAutoMovieEnvironmentPlanPoint[][] = []): IAutoMovieRigSolidGround =>
  ({ kind: "terrain", id: "ground", material: "soil", ground: { kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule, boundary, holes } });

function prepare(source: IAutoMovieRigSolid | ISurfaceGapPoints): ISurfaceGapBody {
  const read = prepareSurfaceGap(source);
  assert.ok(read.success, JSON.stringify(read));
  return read.value;
}
function gap(
  a: IAutoMovieRigSolid | ISurfaceGapPoints, placeA: IAutoMovieRigidTransform, b: IAutoMovieRigSolid | ISurfaceGapPoints, placeB: IAutoMovieRigidTransform, within: number = Infinity,
): ISurfaceGap | null {
  const one = prepare(a), two = prepare(b), out = createSurfaceGap();
  if (!readSurfaceGap(one, placeA, two, placeB, within, createSurfaceGapWorkspace([one, two]), out)) return null;
  nearPoint(out.pointB, AutoMovieGeometryVector3.add(out.pointA, AutoMovieGeometryVector3.scale(out.normal, out.distance)));
  near(AutoMovieGeometryVector3.length(out.normal), 1);
  return out;
}
const near = (actual: number, expected: number, tolerance: number = 1e-9): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number = 1e-7): void => near(AutoMovieGeometryVector3.distance(actual, expected), 0, tolerance);

const BOX = mesh([{ middle: at(0, 0, 0), half: at(0.5, 0.5, 0.5) }]);

function checkOffset(
  solid: IAutoMovieRigSolid,
  position: IAutoMovieVector3,
  wall: IAutoMovieRigSolid,
  expected: number,
  other: IAutoMovieRigidTransform = place(),
  rotation: IAutoMovieQuaternion = STILL,
): void {
  const a = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid);
  const b = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(wall);
  assert.ok(a.success && b.success);
  const work = AutoMovieGeometrySurfaceGapOperations.createSurfaceGapWorkspace([a.value, b.value]);
  for (const reverse of [false, true]) {
    const out = AutoMovieGeometrySurfaceGapOperations.createSurfaceGap();
    const read = (limit: number): boolean => reverse
      ? AutoMovieGeometrySurfaceGapOperations.readSurfaceGap(b.value, other, a.value, place(position, rotation), limit, work, out)
      : AutoMovieGeometrySurfaceGapOperations.readSurfaceGap(a.value, place(position, rotation), b.value, other, limit, work, out);
    assert.ok(read(Infinity));
    assert.equal(out.distance, expected);
    assert.equal(read(0), expected < 0);
    out.distance = 13;
    out.pointA.x = 91;
    out.pointB.y = 17;
    const before = structuredClone(out);
    assert.equal(read(expected), false);
    assert.deepEqual(out, before);
  }
}

describe("readSurfaceGap", () => {
  it("keeps both turns of a mesh edge when a sphere centre lies on it", () => {
    const flip = place(at(0, 0, 0), { x: 0, y: 0, z: 1, w: 0 });
    for (const z of [0.6, 0.8]) {
      const w = z === 0.6 ? 0.8 : 0.6;
      const rotation = { x: 0, y: 0, z, w };
      for (const h of [1, powerOfTwo(50), powerOfTwo(54)]) {
        const radius = h === 1 ? powerOfTwo(-56) : 0.015625;
        const wall: IAutoMovieRigSolidMesh = {
          ...base, kind: "mesh", closed: false, transform: place(at(0, 0, 0), rotation),
          positions: Float64Array.of(h, 0, 0, h, 0.125, 0, h, 0, 1),
          indices: Uint32Array.of(0, 1, 2),
        };
        const ball = { ...base, kind: "sphere" as const, radius, transform: place(at(-h, 0, 0.25)) };
        const pose = place(at(0, 0, 0), rotation);
        checkOffset(ball, pose.position, wall, -radius, flip, rotation);
        const one = gap(ball, pose, wall, flip)!;
        const two = gap(wall, flip, ball, pose)!;
        assert.equal(one.pointB.z, 0.25);
        assert.equal(one.pointA.z, 0.25);
        assert.deepEqual(one.pointB, two.pointA);
        assert.deepEqual(one.pointA, two.pointB);
        assert.ok(Math.abs(Math.abs(one.normal.x) - 0.28) <= Number.EPSILON);
        assert.ok(Math.abs(Math.abs(one.normal.y) - 0.96) <= Number.EPSILON);
        assert.equal(one.normal.x, -two.normal.x);
        assert.equal(one.normal.y, -two.normal.y);
      }
    }
  });

  it("retains the original box and hull before the solid rotation", () => {
    const radius = powerOfTwo(-56);
    for (const z of [0.6, 0.8]) {
      const rotation = { x: 0, y: 0, z, w: z === 0.6 ? 0.8 : 0.6 };
      const transform = place(at(0, 0, 0), rotation);
      const hull: IAutoMovieRigSolid = {
        ...base, kind: "hull", transform,
        points: Array.from({ length: 8 }, (_, i) => at(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1)),
      };
      for (const x of [-0.75, 0.5, 0.75]) {
        const ball = { ...base, kind: "sphere" as const, radius, transform: place(at(x, 1, 0)) };
        checkOffset(ball, at(0, 0, 0), hull, -radius, place(), rotation);
        checkOffset(ball, at(0, 0, 0), {
          ...base, kind: "box", halfExtents: at(1, 1, 1), transform,
        }, -radius, place(), rotation);
      }
    }
  });

  it("keeps a transformed mesh origin through a cyclic turn", () => {
    const far = powerOfTwo(54);
    const rotation = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    const wall: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false, transform: place(at(far, 1, 0)),
      positions: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1),
      indices: Uint32Array.of(0, 1, 2),
    };
    const pose = place(at(0, -far, 0), rotation);
    const ball = { ...base, kind: "sphere" as const, radius: 0.3125, transform: place(at(0.25, 0.25, 1.25)) };
    checkOffset(ball, at(0, 0, 0), wall, -0.0625, pose);
    assert.deepEqual(gap(ball, place(), wall, pose)!.pointB, at(0.25, 0, 1.25));
    assert.deepEqual(gap(wall, pose, ball, place())!.pointA, at(0.25, 0, 1.25));
  });

  for (const kind of ["box", "capsule"] as const)
    it(`keeps the relative translation of a ${kind} across mesh and solid frames`, () => {
      const d = powerOfTwo(-56);
      const shape: IAutoMovieRigSolid = kind === "box"
        ? { ...base, kind, halfExtents: at(1, 1, 1) }
        : { ...base, kind, halfLength: 1, radius: 0.125 };
      const height = kind === "box" ? 1 : 1.125;
      const wall: IAutoMovieRigSolidMesh = {
        ...base, kind: "mesh", closed: false,
        positions: Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 1),
        indices: Uint32Array.of(0, 1, 2),
      };
      const raised = place(at(0, height, 0));
      for (const y of [d, -d]) {
        const offset = at(0, y, 0);
        checkOffset(shape, offset, wall, -y, raised);
        checkOffset(shape, offset, { ...wall, transform: raised }, -y);
        checkOffset({ ...shape, transform: place(offset) }, at(0, 0, 0), wall, -y, raised);
        checkOffset(shape, offset, box(1, 1, 1), -y, place(at(0, height + 1, 0)));
        const closed = mesh([{ middle: at(0, 0, -2), half: at(2, 2, 2) }]);
        checkOffset(shape, offset, closed, -y, place(at(0, height + 2, 2)));
      }
    });

  it("keeps the side of a closed wall across a sub-ulp placement", () => {
    const d = powerOfTwo(-56);
    const wall = mesh([{ middle: at(0, 0, -0.5), half: at(0.5, 0.5, 0.5) }]);
    for (const side of [1, -1]) {
      const ball = { ...base, kind: "sphere" as const, radius: d / 2, transform: place(at(side / 2, 0, -0.5)) };
      checkOffset(ball, at(-side * d, 0, 0), wall, -3 * d / 2);
      checkOffset(ball, at(side * d, 0, 0), wall, d / 2);
    }
  });

  it("keeps the wall side at each face and through exact facet tangency", () => {
    const d = powerOfTwo(-56);
    const wall = mesh([{ middle: at(0, 0, -0.5), half: at(0.5, 0.5, 0.5) }]);
    for (const side of [1, -1])
      for (const axis of [at(0, side, 0), at(0, 0, side)]) {
        const centre = AutoMovieGeometryVector3.add(at(0, 0, -0.5), AutoMovieGeometryVector3.scale(axis, 0.5));
        const ball = { ...base, kind: "sphere" as const, radius: d / 2, transform: place(centre) };
        checkOffset(ball, AutoMovieGeometryVector3.scale(axis, -d), wall, -3 * d / 2);
        checkOffset(ball, AutoMovieGeometryVector3.scale(axis, d), wall, d / 2);
      }
    checkOffset(box(1, 1, 1), at(0, 0, 0), {
      ...base, kind: "mesh", closed: false,
      positions: Float64Array.of(-1, 1, -1, 1, 1, -1, 0, 1, 1),
      indices: Uint32Array.of(0, 1, 2),
    }, 0);
  });

  it("keeps a compound exit after cancellation within the moving body", () => {
    const wall: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false,
      positions: Float64Array.from([0.25, 3].flatMap((x) => [x, -1, -1, x, 1, -1, x, 0, 1])),
      indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
    };
    for (const x of [0, powerOfTwo(54), -powerOfTwo(54)])
      checkOffset({ ...base, kind: "sphere", radius: 0.5, transform: place(at(x, 0, 0)) }, at(-x, 0, 0), wall, -0.25);
  });

  it("preserves a sub-ulp facet penetration against an open triangle", () => {
    const wall: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false,
      positions: Float64Array.of(-1, 1, -1, 1, 1, -1, 0, 1, 1),
      indices: Uint32Array.of(0, 1, 2),
    };
    const d = powerOfTwo(-56);
    for (const y of [d, -d]) checkOffset(box(1, 1, 1), at(0, y, 0), wall, -y);
  });

  it("keeps closed volume parity when the fifth power of the scale vanishes", () => {
    for (const exponent of [0, -200, -220, -300, -600]) {
      const s = powerOfTwo(exponent);
      const walls = mesh([{ middle: at(0, 0, -0.5 * s), half: at(0.5 * s, 0.5 * s, 0.5 * s) }]);
      const ball = sphere(0.125 * s);
      for (const reverse of [false, true]) {
        const ask = (height: number, limit: number): ISurfaceGap | null => reverse
          ? gap(walls, place(), ball, place(at(0, 0, height * s)), limit)
          : gap(ball, place(at(0, 0, height * s)), walls, place(), limit);
        near(ask(-0.5, Infinity)!.distance / s, -0.625);
        near(ask(-0.5, 0)!.distance / s, -0.625);
        near(ask(0.5, Infinity)!.distance / s, 0.375);
        assert.equal(ask(0.5, 0), null);
      }
    }
  });

  it("retains tiny mesh faces alone and next to distant ordinary faces", () => {
    for (const exponent of [-540, -600]) {
      const s = powerOfTwo(exponent);
      const ball = sphere(0.5 * s);
      const pose = place(at(0.25 * s, 0.25 * s, 0.25 * s));
      for (const count of [3, 6]) {
        const sheet: IAutoMovieRigSolidMesh = {
          ...base, kind: "mesh", closed: false, indices: Uint32Array.from({ length: count }, (_, i) => i),
          positions: Float64Array.of(0, 0, 0, s, 0, 0, 0, s, 0, 0, 0, 10, 4, 0, 10, 0, 1, 10),
        };
        assert.equal(prepare(sheet).corners.length, 3 * count);
        for (const reverse of [false, true]) {
          const ask = (limit: number): ISurfaceGap | null => reverse
            ? gap(sheet, place(), ball, pose, limit) : gap(ball, pose, sheet, place(), limit);
          const read = ask(0);
          assert.ok(read, `scale 2^${exponent}, ${count / 3} faces, reverse=${reverse}`);
          assert.equal(read.distance / s, -0.25);
          assert.equal((reverse ? read.pointB : read.pointA).z / s, -0.25);
          assert.equal(ask(-0.25 * s), null);
        }
      }
    }
  });

  it("keeps cylinder endpoints and rim through a cancelling placement", () => {
    for (const sign of [-1, 1]) {
      const far = sign * powerOfTwo(54);
      const drum: IAutoMovieRigSolid = {
        ...base, kind: "cylinder", halfLength: 1, radius: 0.125, transform: place(at(0, far, 0)),
      };
      const pose = place(at(0, -far, 0));
      const y = sign * 0.9375;
      const sheet: IAutoMovieRigSolidMesh = {
        ...base, kind: "mesh", closed: false, indices: Uint32Array.of(0, 1, 2),
        positions: Float64Array.of(-1, y, -1, 1, y, -1, 0, y, 1),
      };
      for (const reverse of [false, true]) {
        const ask = (limit: number): ISurfaceGap | null => reverse
          ? gap(sheet, place(), drum, pose, limit) : gap(drum, pose, sheet, place(), limit);
        assert.equal(ask(Infinity)?.distance, -0.0625);
        assert.equal(ask(0)?.distance, -0.0625);
        assert.equal(ask(-0.0625), null);
      }
    }
  });

  it("preserves the side of a cylinder after cancelling a radial translation", () => {
    const far = powerOfTwo(54);
    const drum: IAutoMovieRigSolid = {
      ...base, kind: "cylinder", halfLength: 1, radius: 0.125, transform: place(at(far, 0, 0)),
    };
    const pose = place(at(-far, 0, 0));
    const sheet: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false, indices: Uint32Array.of(0, 1, 2),
      positions: Float64Array.of(0.25, -4, -4, 0.25, 4, -4, 0.25, 0, 4),
    };
    for (const reverse of [false, true]) {
      const ask = (limit: number): ISurfaceGap | null => reverse
        ? gap(sheet, place(), drum, pose, limit) : gap(drum, pose, sheet, place(), limit);
      near(ask(Infinity)!.distance, 0.125);
      assert.equal(ask(0), null);
    }
  });

  it("tries compound exits relative to a large common placement", () => {
    for (const offset of [0, powerOfTwo(54), -powerOfTwo(54)]) {
      const pose = place(at(offset, 0, 0));
      const ball: IAutoMovieRigSolid = { ...base, kind: "sphere", radius: 0.5, transform: place(at(0.25, 0, 0)) };
      // The negative offset cuts a second face and requires the joint exit solver.
      for (const far of [3, 4, -0.125, 0.125]) {
        const sheet: IAutoMovieRigSolidMesh = {
          ...base, kind: "mesh", closed: false, indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
          positions: Float64Array.of(0, -1, -1, 0, 1, -1, 0, 0, 1, far, -1, -1, far, 1, -1, far, 0, 1),
        };
        for (const reverse of [false, true]) {
          const ask = (limit: number): ISurfaceGap | null => reverse
            ? gap(sheet, pose, ball, pose, limit) : gap(ball, pose, sheet, pose, limit);
          const depth = far === 0.125 ? -0.375 : -0.25;
          assert.equal(ask(Infinity)?.distance, depth);
          assert.equal(ask(0)?.distance, depth);
          assert.equal(ask(depth), null);
        }
      }
    }
  });

  it("keeps mesh topology before a cancelling solid and link placement", () => {
    const far = powerOfTwo(54);
    const source: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false,
      transform: place(at(far, 0, 0)),
      positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 10, 4, 0, 10, 0, 1, 10),
      indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
    };
    for (const count of [3, 6]) {
      const sheet = prepare({ ...source, indices: source.indices.slice(0, count) });
      assert.equal(sheet.corners.length, 3 * count);
      const ball = prepare(sphere(0.5));
      const work = createSurfaceGapWorkspace([ball, sheet]);
      const out = createSurfaceGap();
      for (const reverse of [false, true]) {
        const p = place(at(-far, 0, 0)), q = place(at(0.25, 0.25, 0.25));
        const ask = (limit: number): boolean => reverse
          ? readSurfaceGap(sheet, p, ball, q, limit, work, out)
          : readSurfaceGap(ball, q, sheet, p, limit, work, out);
        assert.ok(ask(0));
        assert.equal(out.distance, -0.25);
        nearPoint(reverse ? out.pointA : out.pointB, at(0.25, 0.25, 0));
        nearPoint(reverse ? out.pointB : out.pointA, at(0.25, 0.25, -0.25));
        assert.equal(ask(-0.25), false);
      }
    }
  });

  it("retains the low bit of a placed mesh origin through the sphere cutoff", () => {
    const sheet: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false, indices: Uint32Array.of(0, 1, 2),
      transform: place(at(1, 0, 0)),
      positions: Float64Array.of(0, -1, -1, 0, 1, -1, 0, 0, 1),
    };
    const unit = powerOfTwo(-54);
    const ball = sphere(3 * unit);
    const p = place(at(2 * unit, 0, 0)), q = place(at(1 + Number.EPSILON, 0, 0));
    for (const reverse of [false, true]) {
      const ask = (limit: number): ISurfaceGap | null => reverse
        ? gap(sheet, p, ball, q, limit) : gap(ball, q, sheet, p, limit);
      const read = ask(0);
      assert.ok(read);
      assert.equal(read.distance, -unit);
      assert.equal((reverse ? read.pointA : read.pointB).x, 1);
      assert.equal(ask(-unit), null);
    }
  });

  it("separates a translated segment from a triangle through either endpoint", () => {
    const far = powerOfTwo(54);
    const shape: IAutoMovieRigSolid = {
      ...base, kind: "capsule", halfLength: 1, radius: 0.125, transform: place(at(0, far, 0)),
    };
    for (const sign of [-1, 1]) {
      const y = sign * 1.0625;
      const sheet: IAutoMovieRigSolidMesh = {
        ...base, kind: "mesh", closed: false, indices: Uint32Array.of(0, 1, 2),
        positions: Float64Array.of(-1, y, -1, 1, y, -1, 0, y, 1),
      };
      const pose = place(at(0, -far, 0));
      for (const reverse of [false, true]) {
        const ask = (limit: number): ISurfaceGap | null => reverse
          ? gap(sheet, place(), shape, pose, limit) : gap(shape, pose, sheet, place(), limit);
        const read = ask(0);
        assert.ok(read);
        assert.equal(read.distance, -0.0625);
        nearPoint(reverse ? read.pointB : read.pointA, at(0, sign * 1.125, 0));
        nearPoint(reverse ? read.pointA : read.pointB, at(0, y, 0));
        assert.equal(ask(-0.0625), null);
      }
    }
  });

  it("uses the mesh origin in support searches and across tree leaves at a common large placement", () => {
    const far = powerOfTwo(54);
    const pose = place(at(0, far, 0));
    const plane: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false, transform: place(at(0, 1.0625, 0)),
      positions: Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 1),
      indices: Uint32Array.of(0, 1, 2),
    };
    const capsule: IAutoMovieRigSolid = { ...base, kind: "capsule", radius: 0.125, halfLength: 1 };
    const plates: IAutoMovieRigSolidMesh = {
      ...plane,
      positions: Float64Array.from([0, -1, -2, -3, -4, -5].flatMap((y) =>
        [-0.125, y, -0.125, 0.125, y, -0.125, 0, y, 0.125])),
      indices: Uint32Array.from({ length: 18 }, (_, i) => i),
    };
    const ball: IAutoMovieRigSolid = { ...base, kind: "sphere", radius: 0.125, transform: place(at(0, 1.25, 0)) };
    for (const reverse of [false, true]) {
      const ask = (body: IAutoMovieRigSolid, sheet: IAutoMovieRigSolidMesh, limit: number): ISurfaceGap | null =>
        reverse ? gap(sheet, pose, body, pose, limit) : gap(body, pose, sheet, pose, limit);
      assert.equal(ask(ball, plates, 0.1)?.distance, 0.0625);
      assert.equal(ask(capsule, plane, 0)?.distance, -0.0625);
      assert.equal(ask(capsule, plane, -0.0625), null);
    }
  });

  it("leaves all output untouched at a rejected depth and at exact tangency", () => {
    const ball = prepare(sphere(0.5));
    for (const indices of [Uint32Array.of(0, 1, 2), Uint32Array.of(0, 1, 2, 0, 2, 3)]) {
      const sheet = prepare({
        ...base, kind: "mesh", closed: false, indices,
        positions: Float64Array.of(0, -1, -1, 0, 1, -1, 0, 0, 1, 0, -2, 1),
      });
      const work = createSurfaceGapWorkspace([sheet, ball]);
      for (const reverse of [false, true]) {
        const out = createSurfaceGap();
        out.distance = 17;
        out.pointA.x = 19;
        out.pointB.y = 23;
        const before = structuredClone(out);
        for (const [x, limit] of [[0.25, -1], [0.25, -0.25], [0.5, 0]] as const) {
          const pose = place(at(x, 0, 0));
          assert.equal(reverse ? readSurfaceGap(sheet, place(), ball, pose, limit, work, out)
            : readSurfaceGap(ball, pose, sheet, place(), limit, work, out), false);
          assert.deepEqual(out, before);
        }
      }
    }
  });

  it("returns finite penetration on a plane at the largest common coordinate", () => {
    for (const x of [0, Number.MAX_VALUE / 2, Number.MAX_VALUE]) {
      const sheet = prepare({
        ...base, kind: "mesh", closed: false, indices: Uint32Array.of(0, 1, 2),
        positions: Float64Array.of(x, 0, 0, x, 1, 0, x, 0, 1),
      });
      const ball = prepare(sphere(0.125));
      const work = createSurfaceGapWorkspace([sheet, ball]);
      const out = createSurfaceGap();
      const pose = place(at(x, 0.25, 0.25));
      for (const reverse of [false, true]) {
        assert.ok(reverse ? readSurfaceGap(sheet, place(), ball, pose, 0, work, out)
          : readSurfaceGap(ball, pose, sheet, place(), 0, work, out));
        assert.equal(out.distance, -0.125);
        assert.equal(Math.abs(out.normal.x), 1);
        assert.deepEqual(reverse ? out.pointA : out.pointB, at(x, 0.25, 0.25));
        assert.ok(Number.isFinite(out.pointA.x) && Number.isFinite(out.pointB.x));
      }
    }
  });

  it("encloses both ends of a translated capsule in its packed surface", () => {
    const far = powerOfTwo(54);
    const body = prepare({
      ...base, kind: "capsule", halfLength: 1, radius: 0.125,
      transform: { position: at(0, far, 0), rotation: STILL },
    });
    assert.ok(body.nodes[1]! < far && body.nodes[4]! > far);
    assert.ok(body.reach >= 1.125);
  });

  it("preserves strict admission and both witnesses across a compound surface walk", () => {
    const r = powerOfTwo(-55);
    const parts = points([[at(1, 0, 0)], [at(3, 0, 0)]], r);
    const read = gap(parts, place(), sphere(r), place(), 1);
    assert.ok(read);
    assert.equal(read.distance, 1);
    assert.equal(read.pointB.x, r);
    assert.equal(gap(parts, place(), sphere(r), place(), 1 - powerOfTwo(-53)), null);
  });

  it("keeps the common extreme coordinate of a packed triangle", () => {
    const x = Number.MAX_VALUE;
    const triangle = createSurfaceGapTriangle();
    fillSurfaceGapTriangle(triangle, Float64Array.of(x, 0, 0, x, 1, 0, x, 0, 1), 0, null, 0);
    assert.equal(triangle.centre[0], x);
    near(triangle.reach, Math.sqrt(5) / 3);
  });

  it("reads a box in triangles as the same box without them, apart and in each other", () => {
    const random = createRandom("00112233445566778899");
    let drawn = 0, inside = 0;
    const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
    const spot = (size: number): IAutoMovieVector3 => at(between(-size, size), between(-size, size), between(-size, size));
    for (let trial = 0; trial < 60; ++trial) {
      const a = [box(0.2, 0.1, 0.15), sphere(0.2), cylinder(0.2, 0.1)][trial % 3]!;
      const placeA = place(spot(0.9), AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(spot(1)))(between(-180, 180)));
      const whole = gap(a, placeA, box(0.5, 0.5, 0.5), place())!, drawnBox = gap(a, placeA, BOX, place())!;
      if (whole.distance < 0) ++inside;
      if (whole.distance >= 0) {
        near(drawnBox.distance, whole.distance);
        nearPoint(drawnBox.normal, whole.normal, 1e-6);
        nearPoint(drawnBox.pointA, whole.pointA, 1e-6);
      } else {
        // The shift does part them, so it is no shorter than the least one.
        assert.ok(drawnBox.distance <= whole.distance + 1e-7, `${drawnBox.distance} is less than ${whole.distance}`);
        const parted = place(AutoMovieGeometryVector3.subtract(placeA.position, AutoMovieGeometryVector3.scale(drawnBox.normal, 1e-6 - drawnBox.distance)), placeA.rotation);
        assert.ok(gap(a, parted, box(0.5, 0.5, 0.5), place())!.distance > 0);
      }
    }
    assert.ok(inside > 5, `${inside} pairs overlap`);
  });

  it("finds the least shift out of the nearest side of a mesh", () => {
    for (const [middle, normal] of [[at(0.55, 0.1, 0), at(-1, 0, 0)], [at(0.1, 0.58, -0.2), at(0, -1, 0)], [at(0.3, 0, -0.56), at(0, 0, 1)]] as const) {
      const read = gap(sphere(0.1), place(middle), BOX, place())!;
      near(read.distance, Math.max(Math.abs(middle.x), Math.abs(middle.y), Math.abs(middle.z)) - 0.6, 1e-7);
      nearPoint(read.normal, normal, 1e-6);
      assert.equal(read.least, false);
    }
  });

  it("parts two bodies of many hollows with a few searches for each way out", () => {
    const bars = mesh([
      { middle: at(0, 0, 0), half: at(0.5, 0.1, 0.1) }, { middle: at(0, 0.3, 0), half: at(0.1, 0.18, 0.1) }, { middle: at(0, -0.3, 0), half: at(0.1, 0.18, 0.1) },
      { middle: at(0, 0, 0.3), half: at(0.1, 0.1, 0.18) }, { middle: at(0, 0, -0.3), half: at(0.1, 0.1, 0.18) },
    ]);
    const one = prepare(bars), random = createRandom("99887766554433221100");
    const said: string[] = [];
    let drawn = 0, parted = 0, most = 0, all = 0, depth = 0;
    const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
    const spot = (size: number): IAutoMovieVector3 => at(between(-size, size), between(-size, size), between(-size, size));
    for (let trial = 0; trial < 60; ++trial) {
      const placeA = place(spot(0.4), AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(spot(1)))(between(-180, 180)));
      const work = createSurfaceGapWorkspace([one]), out = createSurfaceGap();
      let walks = 0, { mode } = work;
      Object.defineProperty(work, "mode", { get: () => mode, set: (next: typeof mode) => { mode = next; ++walks; } });
      assert.ok(readSurfaceGap(one, placeA, one, place(), Infinity, work, out));
      if (out.distance >= 0) continue;
      ++parted;
      all += walks;
      most = Math.max(most, walks);
      depth -= out.distance;
      const free = place(AutoMovieGeometryVector3.subtract(placeA.position, AutoMovieGeometryVector3.scale(out.normal, 1e-6 - out.distance)), placeA.rotation);
      const left = gap(bars, free, bars, place())!.distance;
      if (left <= 0) said.push(`round ${trial}: ${out.distance} leaves ${left}`);
    }
    assert.ok(parted > 40, `${parted} pairs overlap`);
    assert.deepEqual(said, []);
    // Old halving took 2,045 walks (202 at most) over these 60 pairs and left one pair cutting by 0.043 m.
    assert.ok(most <= 40, `${most} walks at most for one pair`);
    assert.ok(all <= parted * 22, `${all} walks for ${parted} pairs`);
  });

  it("takes a solid out of a volume whose wall it does not touch", () => {
    const read = gap(sphere(0.05), place(at(0.1, 0.3, 0)), BOX, place())!;
    near(read.distance, -0.25, 1e-7);
    nearPoint(read.normal, at(0, -1, 0), 1e-6);
    const turned = gap(BOX, place(), sphere(0.05), place(at(0.1, 0.3, 0)))!;
    near(turned.distance, -0.25, 1e-7);
    nearPoint(turned.normal, at(0, 1, 0), 1e-6);
  });

  it("finds a second shell of a mesh that alone holds the other solid", () => {
    const two = mesh([{ middle: at(0, 0, 0), half: at(0.1, 0.1, 0.1) }, { middle: at(3, 0, 0), half: at(0.02, 0.02, 0.02) }]);
    assert.ok(gap(two, place(), mesh([{ middle: at(3, 0, 0), half: at(0.5, 0.5, 0.5) }]), place())!.distance < 0);
  });

  it("stands a box on triangles at the middle of what they share", () => {
    const table = mesh([{ middle: at(0, 0, 0), half: at(1, 0.5, 1) }]);
    const read = gap(box(0.2, 0.1, 0.2), place(at(0.3, 0.7, -0.1)), table, place())!;
    near(read.distance, 0.1);
    nearPoint(read.normal, at(0, -1, 0));
    nearPoint(read.pointA, at(0.3, 0.6, -0.1));
    assert.equal(read.only, false);
    assert.equal(read.least, true);
  });

  it("lays a barrel on triangles at the middle of its line", () => {
    const table = mesh([{ middle: at(0, 0, 0), half: at(1, 0.5, 1) }]);
    const read = gap(cylinder(0.3, 0.1), place(at(0.2, 0.61, 0.1), about(0, 0, 1, 90)), table, place())!;
    near(read.distance, 0.01);
    nearPoint(read.pointA, at(0.2, 0.51, 0.1));
    assert.equal(read.only, false);
  });

  it("counts a corner once however many triangles meet in it", () => {
    // Two spikes of a different number of triangles stand equally high.
    const spike = (x: number, sides: number): { positions: number[]; triangles: number[][] } => ({
      positions: [x, 0, 0, ...Array.from({ length: sides }, (_, i) => [x + 0.1 * Math.cos(2 * Math.PI * i / sides), -0.2, 0.1 * Math.sin(2 * Math.PI * i / sides)]).flat()],
      triangles: Array.from({ length: sides }, (_, i) => [0, 1 + (i + 1) % sides, 1 + i]),
    });
    const one = spike(-0.5, 3), two = spike(0.5, 8);
    const solid: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false, positions: Float64Array.from([...one.positions, ...two.positions]),
      indices: Uint32Array.from([...one.triangles.flat(), ...two.triangles.flat().map((corner) => corner + 4)]),
    };
    const read = gap(box(2, 0.1, 2), place(at(0, 0.3, 0)), solid, place())!;
    near(read.distance, 0.2);
    nearPoint(read.pointB, at(0, 0, 0));
    assert.equal(read.only, false);
  });

  it("reads a line of a site by its stretches and not by their hull", () => {
    const bow = points([[at(-1, 0, 0), at(0, 1, 0)], [at(0, 1, 0), at(1, 0, 0)]], 0.05);
    const read = gap(sphere(0.1), place(at(0, 0, 0)), bow, place())!;
    near(read.distance, Math.SQRT1_2 - 0.15);
    assert.equal(read.only, false);
    near(gap(sphere(0.1), place(at(0, 0.5, 0)), points([[at(-1, 0, 0), at(0, 1, 0), at(1, 0, 0)]], 0.05), place())!.distance, -0.15);
  });

  it("rolls a wheel over a barrel at the one place where they touch", () => {
    const wheel = points([[at(0, 0, 0)]], 0.02, { axis: at(0, 0, 1), radius: 0.3 });
    const read = gap(wheel, place(at(0, 1, 0)), cylinder(1, 0.5), place(at(0, 0, 0), about(1, 0, 0, 90)))!;
    near(read.distance, 0.18);
    nearPoint(read.pointA, at(0, 0.68, 0));
    // Its rim turns, and the place of touch stays.
    nearPoint(gap(wheel, place(at(0, 1, 0), about(0, 0, 1, 77)), cylinder(1, 0.5), place(at(0, 0, 0), about(1, 0, 0, 90)))!.pointA, at(0, 0.68, 0));
  });

  it("raises a solid out of a ground, however deep it lies", () => {
    const floor = ground({ kind: "constant", value: 0.25 });
    near(gap(box(0.1, 0.1, 0.1), place(at(0.3, 1, 0.2)), floor, place())!.distance, 0.65);
    for (const depth of [0.05, 0.4, 1.5]) {
      const read = gap(box(0.1, 0.1, 0.1), place(at(0, 0.25 - depth, 0)), floor, place())!;
      near(read.distance, -depth - 0.1, 1e-7);
      nearPoint(read.normal, at(0, -1, 0), 1e-6);
    }
    // Far below the walls of the drawing the ground is still there, and its side is nearer than its face.
    const deep = gap(box(0.1, 0.1, 0.1), place(at(1.5, -40, 0)), floor, place())!;
    near(deep.distance, -0.6, 1e-6);
    nearPoint(deep.normal, at(-1, 0, 0), 1e-6);
  });

  it("ends a ground of a stated depth, so that a solid stands free below it", () => {
    const { ground: earth, ...rest } = ground({ kind: "constant", value: 3 });
    const deck = (depth: number): IAutoMovieRigSolidGround => ({ ...rest, ground: { ...earth, depth } });
    for (const depth of [0, 0.2]) {
      const below = gap(box(0.1, 0.1, 0.1), place(at(0.3, 1, 0.2)), deck(depth), place())!;
      near(below.distance, 1.9 - depth);
      nearPoint(below.normal, at(0, 1, 0), 1e-6);
    }
    near(gap(box(0.1, 0.1, 0.1), place(at(0.3, 3.05, 0.2)), deck(0.2), place())!.distance, -0.05, 1e-7);
    // A crumb in the middle of a thick deck is in it.
    assert.ok(gap(box(0.01, 0.01, 0.01), place(at(0.3, 2.5, 0.2)), deck(1), place())!.distance < 0);
  });

  it("tells how far the triangles of a bent ground may be off", () => {
    const rule: IAutoMovieHeightRule = { kind: "heightfield", originX: -2, originZ: -2, spacingX: 4, spacingZ: 4, columns: 2, rows: 2, samples: [0, 0, 0, 0.4] };
    const read = gap(sphere(0.1), place(at(0, 2, 0)), ground(rule), place())!;
    near(read.spread, 0.1);
    // The rule has the height 0.1 there.
    const straight = 2 - 0.1 - 0.1;
    assert.ok(Math.abs(read.distance - straight) <= read.spread + 0.01);
  });

  it("gives an open surface no inside, and parts it on the shorter side", () => {
    const sheet: IAutoMovieRigSolidMesh = {
      ...base, kind: "mesh", closed: false, positions: Float64Array.of(-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1), indices: Uint32Array.of(0, 2, 1, 0, 3, 2),
    };
    const above = gap(sphere(0.1), place(at(0, 0.03, 0)), sheet, place())!, below = gap(sphere(0.1), place(at(0, -0.03, 0)), sheet, place())!;
    near(above.distance, -0.07, 1e-7);
    nearPoint(above.normal, at(0, -1, 0), 1e-6);
    near(below.distance, -0.07, 1e-7);
    nearPoint(below.normal, at(0, 1, 0), 1e-6);
  });

  it("changes by the velocities of its two points along the normal, on triangles and in them", () => {
    const step = 1e-5;
    const still = place(at(0.1, 0.55, 0.2), about(1, 2, 3, 40));
    for (const lift of [0.3, -0.05]) {
      const from = place(AutoMovieGeometryVector3.add(still.position, at(0, lift, 0)), still.rotation);
      const read = gap(cylinder(0.2, 0.1), from, BOX, place())!;
      const velocity = at(0.3, -1, 0.2);
      const after = gap(cylinder(0.2, 0.1), place(AutoMovieGeometryVector3.add(from.position, AutoMovieGeometryVector3.scale(velocity, step)), from.rotation), BOX, place())!;
      // A rim of a tenth of a metre bends the gap by half the step over that radius.
      near((after.distance - read.distance) / step, -AutoMovieGeometryVector3.dot(read.normal, velocity), 5e-4);
    }
  });

  it("answers only what is nearer than asked, and the same whatever was read before", () => {
    assert.equal(gap(sphere(0.1), place(at(2, 0, 0)), BOX, place(), 1.3), null);
    near(gap(sphere(0.1), place(at(2, 0, 0)), BOX, place(), 1.5)!.distance, 1.4);
    assert.equal(gap(sphere(0.1), place(at(0.55, 0, 0)), BOX, place(), -0.06), null);
    const bodies = [prepare(sphere(0.1)), prepare(BOX), prepare(ground({ kind: "constant", value: -3 }))];
    const work = createSurfaceGapWorkspace(bodies), out = createSurfaceGap();
    const ask = (x: number): ISurfaceGap => {
      readSurfaceGap(bodies[0]!, place(at(x, 0, 0)), bodies[1]!, place(), Infinity, work, out);
      return structuredClone(out);
    };
    const first = ask(0.57);
    ask(4);
    readSurfaceGap(bodies[1]!, place(at(0, -3, 0)), bodies[2]!, place(), Infinity, work, out);
    assert.deepEqual(ask(0.57), first);
  });

  it("gives what stands of a broken surface, and names what is wrong", () => {
    const open = prepareSurfaceGap({ ...BOX, indices: BOX.indices.slice(3) });
    assert.equal(open.success, false);
    assert.equal(open.value?.holds, "nothing");
    const wrong = prepareSurfaceGap({ ...BOX, closed: false, indices: Uint32Array.of(...BOX.indices, 0, 1, 99) });
    assert.equal(wrong.success, false);
    assert.equal(wrong.value?.corners.length, 9 * 12);
    const nothing = prepareSurfaceGap({ ...BOX, indices: new Uint32Array(0) });
    assert.equal(nothing.success, false);
    assert.equal(nothing.value, null);
  });
});
