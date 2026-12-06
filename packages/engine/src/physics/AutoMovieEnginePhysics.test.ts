import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics as Physics,
  type AutoMovieEnginePhysicsGjkTypes as Gjk,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const IDENTITY: IAutoMovieRigidTransform = pose(point());
const H = Math.SQRT1_2;
const TURN_Y: IAutoMovieQuaternion = { x: 0, y: H, z: 0, w: H };
const TURN_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: H, w: H };

describe("prepareFiniteFaceDistance", () => {
  it("measures perpendicular, edge, and corner distances", () => {
    const distance = Physics.prepareFiniteFaceDistance(4, 5);
    assert.equal(distance(point(3, 0, 2)), 0);
    assert.equal(distance(point(0, -2)), 2);
    assert.equal(distance(point(5)), 1);
    assert.equal(distance(point(5, 2, 7)), 3);
  });

  it("retains the distance to a sub-picometre corner", () => {
    const u = 1e-13;
    close(Physics.prepareFiniteFaceDistance(u, u)(point(2 * u, -2 * u, 3 * u)), 3 * u, 1e-27);
  });
});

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
        ...AutoMovieEnginePhysicalHullFaces.build(shape.points),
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
    const parent = { position: point(1, 2, 3), rotation: TURN_Y };
    const radial = Physics.preparePhysicalShapeNormal(sphere(0.1))(parent);
    vector(radial(point(1.06, 1.92, 3), point(0, 1)), point(0.6, -0.8));
    const prepare = Physics.preparePhysicalShapeNormal(capsule(0.05, 0.2));
    vector(prepare(parent)(point(1, 2.1, 2.95), point(0, 1)), point(0, 0, -1));
    vector(prepare(IDENTITY)(point(0.03, 0.24), point(0, 1)), point(0.6, 0.8));
  });

  it("blends box normals smoothly across an edge and returns the hull face normal", () => {
    const half = point(0.1, 0.1, 0.1);
    const up = point(0, 1);
    const readBox = Physics.preparePhysicalShapeNormal(box(half))(IDENTITY);
    const readHull = Physics.preparePhysicalShapeNormal(hull(half))(IDENTITY);
    vector(readBox(point(0.1, 0.02, -0.03), up), point(1), 1e-6);
    vector(readHull(point(0.1, 0.02, -0.03), up), point(1), 1e-6);
    const edge = readBox(point(0.1, 0, 0.1), up);
    vector(edge, point(Math.SQRT1_2, 0, Math.SQRT1_2));
    for (const side of [point(0.1, 0, 0.099), point(0.099, 0, 0.1)]) {
      const adjacent = readBox(side, up);
      assert.ok(adjacent.x * edge.x + adjacent.z * edge.z >= Math.cos(Math.PI / 18));
    }
  });
});

describe("preparePhysicalShapeFaceContact", () => {
  const face = Physics.preparePhysicalShapeFaceContact(IDENTITY, [
    point(-1, 0, -1), point(1, 0, -1), point(1, 0, 1), point(-1, 0, 1),
  ]);

  it("merges but does not overmerge witnesses at the rounding threshold", () => {
    const half = 32 * Number.EPSILON;
    for (const [width, points] of [[half, 2], [half * (1 + Number.EPSILON), 4]] as const) {
      const result = face(box(point(width, 0.125, 0.25)))(pose(point(0, 0.25)));
      assert.ok(result);
      assert.equal(result.clearance, 0.125);
      assert.equal(result.patch?.length, points);
      close(result.point.x, 0);
      close(result.point.z, 0);
    }
  });

  it("returns no witness beyond the bounded face", () => {
    const read = face(box(point(0.25, 0.125, 0.25)));
    assert.equal(read(pose(point(2, 0.25))), undefined);
  });
});

describe("preparePhysicalShapeGjkPair", () => {
  it("gives exact signed bounds for separated, touching, and overlapping spheres", () => {
    const a = sphere(0.25);
    const b = sphere(0.5);
    const read = Physics.preparePhysicalShapeGjkPair(a, b);
    const placedA = Physics.preparePhysicalShapeGjkSolid(a)(IDENTITY);
    const placedB = Physics.preparePhysicalShapeGjkSolid(b);
    const live = Physics.preparePhysicalShapeGjk();
    for (const [y, bound] of [[-2, 1.25], [-0.75, 0], [-0.5, -0.25], [0, -0.75]] as const) {
      const parent = pose(point(0, y));
      for (const measured of [read(IDENTITY, parent, point(0, 1)), live(placedA, placedB(parent))]) {
        assert.equal(measured.lower, bound);
        assert.equal(measured.upper, bound);
        assert.equal(measured.axis !== undefined, bound > 0);
      }
    }
    const floor = Physics.preparePhysicalShapeGjkPair(a, b, -0.25);
    assert.equal(floor(IDENTITY, pose(point(0, -0.5))).lower, -0.25);
  });

  it("keeps tiny singleton and degenerate simplex gaps", () => {
    const gap = 2 ** -44;
    const near = pose(point(gap));
    const same = sphere(0.25);
    const overlapping = Physics.preparePhysicalShapeGjkPair(same, same)(IDENTITY, near);
    assert.equal(overlapping.upper, gap - 0.5);
    assert.equal(overlapping.axis, undefined);
    const tiny = sphere(2 ** -46);
    const readTiny = Physics.preparePhysicalShapeGjkPair(tiny, tiny, 2 ** -45);
    for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const clear = readTiny(IDENTITY, near, point(-scale));
      assert.equal(clear.lower, 2 ** -45);
      assert.equal(clear.upper, 2 ** -45);
      assert.ok(clear.axis && clear.axis.x < 0);
    }
    const panel: IAutoMoviePhysicalShapeHull = {
      ...hull(point(0.5, 0.5, 0.5)),
      points: [point(0, -0.5, -0.5), point(0, -0.5, 0.5), point(0, 0.5, -0.5), point(0, 0.5, 0.5)],
    };
    const thin = Physics.preparePhysicalShapeGjkPair(panel, panel)(IDENTITY, near);
    assert.ok(thin.lower <= gap && thin.upper >= gap);
    close(thin.upper, gap, 1e-25);
  });

  it("distinguishes an unresolved box overlap from proven face touch", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const interior = Physics.preparePhysicalShapeGjkPair(cube, cube)(IDENTITY, IDENTITY);
    assert.equal(interior.lower, -Infinity);
    close(interior.upper, 0, 0);
    assert.equal(interior.axis, undefined);
    const touching = Physics.preparePhysicalShapeGjkPair(cube, cube, 0);
    const result = touching(IDENTITY, pose(point(1)), point(-1));
    close(result.lower, 0, 0);
    close(result.upper, 0, 0);
    assert.equal(result.axis, undefined);
  });

  it("captures local offsets before large common translations", () => {
    const a = sphere(0.25);
    const b = sphere(0.5, pose(point(2)));
    const fixed = Physics.preparePhysicalShapeGjkPair(a, b);
    b.transform.position.x = 4;
    const far = pose(point(2 ** 54));
    const translated = fixed(far, far);
    assert.equal(translated.lower, 1.25);
    assert.equal(translated.upper, 1.25);
    const component = Math.SQRT1_2 * (1 + 2 ** -23);
    const turned = { ...far, rotation: { x: 0, y: 0, z: component, w: component } };
    const rotated = fixed(turned, turned);
    assert.ok(rotated.lower <= 1.25 && rotated.upper >= 1.25);
    close(rotated.lower, 1.25);
    close(rotated.upper, 1.25);

    const live = Physics.preparePhysicalShapeGjk();
    const rounded = live(
      { points: [far.position], radius: 0.25 },
      { points: [far.position], radius: 0.5 },
    );
    assert.equal(rounded.lower, -0.75);
    assert.equal(rounded.upper, -0.75);
  });

  it("reports unresolved bounds for invalid solids and frames", () => {
    const valid: Gjk.ISolid = { points: [point()], radius: 0 };
    const live = Physics.preparePhysicalShapeGjk();
    const read = Physics.preparePhysicalShapeGjkPair(sphere(0.25), sphere(0.5));
    for (const result of [
      live({ ...valid, points: [] }, valid),
      live({ ...valid, radius: -1 }, valid),
      read({ ...IDENTITY, rotation: { x: 0, y: 0, z: 0, w: 0 } }, IDENTITY),
    ]) {
      assert.equal(result.lower, -Infinity);
      assert.equal(result.upper, Infinity);
      assert.equal(result.axis, undefined);
    }
  });

  it("certifies early from the warm support plane and its feasible vertex", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const b = pose(point(2));
    const seed = point(-1, -0.25);
    const read = Physics.preparePhysicalShapeGjkPair(cube, cube, 0.5);
    const tilted = read(IDENTITY, b, seed);
    const projected = 0.75 / Math.sqrt(17 / 16);
    close(tilted.lower, projected, 1e-14);
    close(tilted.upper, Math.SQRT2, 1e-14);
    assert.ok(tilted.lower <= projected && tilted.upper >= Math.SQRT2);
    assert.ok(tilted.axis);
    vector(tilted.axis, seed);
    assert.notEqual(tilted.axis, seed);

    const exact = Physics.preparePhysicalShapeGjkPair(cube, cube, 1);
    const first = exact(IDENTITY, b, point(-1));
    const again = exact(IDENTITY, b, first.axis);
    assert.equal(first.lower, 1);
    assert.equal(first.upper, 1);
    assert.equal(again.lower, 1);
    assert.equal(again.upper, 1);
    assert.ok(first.axis && again.axis);
    assert.notEqual(first.axis, again.axis);
    const reversed = exact(b, IDENTITY, point(1));
    assert.ok(reversed.axis);
    vector(reversed.axis, point(1));
  });

  it("uses an upper witness to disprove a floor while preserving the lower plane", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const read = Physics.preparePhysicalShapeGjkPair(cube, cube, 17 / 16);
    const result = read(IDENTITY, pose(point(2, 0.25, 0.5)), point(-1));
    const upper = Math.sqrt(33 / 32);
    assert.equal(result.lower, 1);
    close(result.upper, upper, 1e-14);
    assert.ok(result.upper >= upper && result.upper < 17 / 16);
    assert.ok(result.axis);
    vector(result.axis, point(-1));
  });

  it("keeps correct bounds after invalid, reversed, and carried seeds", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const read = Physics.preparePhysicalShapeGjkPair(cube, cube);
    for (const seed of [point(), point(Infinity), point(1)]) {
      const result = read(IDENTITY, pose(point(2)), seed);
      close(result.lower, 1);
      close(result.upper, 1);
    }
    const first = read(IDENTITY, pose(point(2)));
    const carried = read(IDENTITY, pose(point(2.125, -0.125, 0.25)), first.axis);
    assert.ok(carried.axis);
    close(carried.lower, 1.125, 1e-9);
    close(carried.upper, 1.125, 1e-9);
    assert.ok(carried.lower <= 1.125 && carried.upper >= 1.125);
  });
});

describe("preparePhysicalShapeGjkSolid", () => {
  it("places box and hull corners through both authored rotations", () => {
    const local = { position: point(1), rotation: TURN_Z };
    const parent = { position: point(3, 4, 5), rotation: TURN_Y };
    const half = point(0.5, 0.25, 0.2);
    const expected = corners(half).map(({ x, y, z }) => point(3 + z, 4 + x, 4 + y));
    for (const shape of [box(half, local), hull(half, local)]) {
      const solid = Physics.preparePhysicalShapeGjkSolid(shape)(parent);
      assert.equal(solid.radius, 0);
      assert.equal(solid.points.length, 8);
      expected.forEach((vertex, index) => vector(solid.points[index]!, vertex));
    }
  });

  it("places a sphere centre while retaining its radius", () => {
    const placed = Physics.preparePhysicalShapeGjkSolid(sphere(0.25, pose(point(0.125))));
    const result = placed({ position: point(3, 4, 5), rotation: TURN_Z });
    vector(result.points[0]!, point(3, 4.125, 5));
    assert.equal(result.points.length, 1);
    assert.equal(result.radius, 0.25);
  });
});

describe("physicalShapeGjkWitness", () => {

  it("returns a point on the second box's near face after rotation", () => {
    const support = Physics.preparePhysicalShapeGjkSupport(box(point(0.5, 0.5, 0.5)));
    const a = support({ ...IDENTITY, rotation: TURN_Z });
    const b = support({ position: point(0, 3), rotation: TURN_Z });
    const result = Physics.physicalShapeGjkWitness(a, b, 1e-9);
    close(result.distance, 2, 1e-9);
    close(result.point.y, 2.5, 1e-9);
    assert.ok(Math.abs(result.point.x) <= 0.5 + 1e-9 && Math.abs(result.point.z) <= 0.5 + 1e-9);
    assert.deepEqual(Physics.physicalShapeGjkWitness(a, b, 1e-9), result);
  });

  it("copies borrowed support points across reentrant reads and argument order", () => {
    const a = Physics.preparePhysicalShapeGjkSupport(sphere(0.25))(IDENTITY);
    const b = Physics.preparePhysicalShapeGjkSupport(sphere(0.5))(pose(point(0, -2)));
    const reverse = Physics.physicalShapeGjkWitness(b, a, 1e-9);
    close(reverse.distance, 1.25, 1e-9);
    vector(reverse.point, point(0, -0.25), 1e-9);

    const shared = point();
    const forward = Physics.physicalShapeGjkWitness(
      (axis) => {
        Physics.physicalShapeGjkWitness(b, a, 1e-9);
        return Object.assign(shared, a(axis));
      },
      (axis) => Object.assign(shared, b(axis)),
      1e-9,
    );
    close(forward.distance, 1.25, 1e-9);
    vector(forward.point, point(0, -1.5), 1e-9);
  });
});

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
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected} ± ${tolerance}, received ${actual}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance = 1e-12): void {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
  close(actual.z, expected.z, tolerance);
}
