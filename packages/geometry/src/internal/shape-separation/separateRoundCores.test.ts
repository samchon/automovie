import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieRigSolidCylinder, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { createRandom } from "../counter-random/createRandom";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { prepareSeparationRound } from "./prepareSeparationRound";
import { separateCores } from "./separateCores";

/** A solid as the greatest reach that it has along any direction, from its declaration alone. */
interface ISolid {
  readonly core: ISeparationCore;
  readonly reach: (way: IAutoMovieVector3) => number;
}
interface IPlaced {
  readonly solid: ISolid;
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
}
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = { id: "solid", material: "wood", transform: { position: at(0, 0, 0), rotation: STILL } };
/** A hull of points, with a disc about `axis` and a ball around each. */
const round = (points: readonly IAutoMovieVector3[], axis: IAutoMovieVector3, disc: number, radius: number): ISolid["reach"] => (way) =>
  Math.max(...points.map((point) => AutoMovieGeometryVector3.dot(point, way))) + disc * AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, way)) + radius;
const cylinder = (halfLength: number, radius: number): ISolid => {
  const shape: IAutoMovieRigSolidCylinder = { ...base, kind: "cylinder", halfLength, radius };
  return { core: prepareSeparationCore(shape), reach: round([at(0, -halfLength, 0), at(0, halfLength, 0)], at(0, 1, 0), radius, 0) };
};
const tyre = (disc: number, radius: number): ISolid => {
  const points: readonly IAutoMovieVector3[] = [at(0, 0, 0), at(0.1, 0, 0)];
  return { core: prepareSeparationRound(points, at(0, 0, 1), disc, radius), reach: round(points, at(0, 0, 1), disc, radius) };
};
const other = (shape: IAutoMoviePhysicalShape, points: readonly IAutoMovieVector3[], radius: number): ISolid =>
  ({ core: prepareSeparationCore(shape), reach: round(points, at(0, 1, 0), 0, radius) });
const box = (x: number, y: number, z: number): ISolid => other({ ...base, kind: "box", halfExtents: at(x, y, z) },
  [0, 1, 2, 3, 4, 5, 6, 7].map((i) => at(i & 1 ? x : -x, i & 2 ? y : -y, i & 4 ? z : -z)), 0);
const sphere = (radius: number): ISolid => other({ ...base, kind: "sphere", radius }, [at(0, 0, 0)], radius);
const capsule = (halfLength: number, radius: number): ISolid =>
  other({ ...base, kind: "capsule", halfLength, radius }, [at(0, -halfLength, 0), at(0, halfLength, 0)], radius);
const place = (solid: ISolid, position: IAutoMovieVector3 = at(0, 0, 0), rotation: IAutoMovieQuaternion = STILL): IPlaced => ({ solid, position, rotation });
const about = (x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.prepareAxisAngle(at(x, y, z))(degrees);
const pack = ({ position: p, rotation: q }: IPlaced): Float64Array => Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w);

function separate(a: IPlaced, b: IPlaced, within: number = Infinity): ISeparation | null {
  const out = createSeparation();
  return separateCores(a.solid.core, pack(a), 0, b.solid.core, pack(b), 0, within, createSeparationWorkspace([a.solid.core, b.solid.core]), out) ? out : null;
}
/** World reach of a placed solid. */
const reachOf = ({ solid, position, rotation }: IPlaced, way: IAutoMovieVector3): number =>
  AutoMovieGeometryVector3.dot(position, way) + solid.reach(AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), way));

const near = (actual: number, expected: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number = 1e-9): void => near(AutoMovieGeometryVector3.distance(actual, expected), 0, tolerance);

/** Directions spread evenly over the sphere (Fibonacci lattice). */
const DIRECTIONS: readonly IAutoMovieVector3[] = Array.from({ length: 2000 }, (_, i) => {
  const z = 1 - (2 * i + 1) / 2000, turn = i * Math.PI * (3 - Math.sqrt(5));
  return at(Math.cos(turn) * Math.sqrt(1 - z * z), Math.sin(turn) * Math.sqrt(1 - z * z), z);
});

/**
 * The signed separation is the greatest gap that any direction leaves between the reaches of
 * both solids: the answer's own direction leaves exactly its distance, and no other one more.
 */
function verify(a: IPlaced, b: IPlaced, read: ISeparation): void {
  const gap = (way: IAutoMovieVector3): number => -reachOf(b, AutoMovieGeometryVector3.scale(way, -1)) - reachOf(a, way);
  near(AutoMovieGeometryVector3.length(read.normal), 1);
  near(gap(read.normal), read.distance, 1e-9);
  nearPoint(read.pointB, AutoMovieGeometryVector3.add(read.pointA, AutoMovieGeometryVector3.scale(read.normal, read.distance)));
  for (const way of DIRECTIONS) {
    assert.ok(gap(way) <= read.distance + 1e-9, `${gap(way)} is more than ${read.distance}`);
    inside(a, read.pointA, way);
    inside(b, read.pointB, way);
  }

  function inside(placed: IPlaced, point: IAutoMovieVector3, way: IAutoMovieVector3): void {
    const projection: number = AutoMovieGeometryVector3.dot(point, way);
    const limit: number = reachOf(placed, way);
    if (projection <= limit + 1e-9) return;
    const { position, rotation, solid: { core } } = placed;
    assert.fail(JSON.stringify({
      projection, limit, way, point, position, rotation, normal: read.normal,
      vertices: Array.from(core.vertices), disc: core.disc?.radius,
    }));
  }
}

const random = createRandom("fedcba9876543210");
let drawn: number = 0;
const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
const somewhere = (size: number): IAutoMovieVector3 => at(between(-size, size), between(-size, size), between(-size, size));
const turned = (): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(somewhere(1)))(between(-180, 180));
const ROUND: Readonly<Record<string, () => ISolid>> = {
  cylinder: () => cylinder(between(0.02, 0.3), between(0.02, 0.2)),
  coin: () => cylinder(between(0.001, 0.005), between(0.05, 0.3)),
  tyre: () => tyre(between(0.05, 0.2), between(0.01, 0.05)),
};
const ALL: Readonly<Record<string, () => ISolid>> = {
  ...ROUND,
  box: () => box(between(0.02, 0.3), between(0.02, 0.3), between(0.02, 0.3)),
  sphere: () => sphere(between(0.02, 0.2)),
  capsule: () => capsule(between(0.02, 0.3), between(0.01, 0.1)),
};

describe("separateRoundCores", () => {
  for (const [name, first] of Object.entries(ROUND))
    for (const [against, second] of Object.entries(ALL))
      it(`leaves the greatest gap over all directions, ${name} and ${against}`, () => {
        for (let trial = 0; trial < 24; ++trial) {
          const a = place(first(), somewhere(trial % 2 ? 0.5 : 0.08), turned()), b = place(second(), somewhere(trial % 2 ? 0.5 : 0.08), turned());
          const read = separate(a, b)!;
          verify(a, b, read);
          near(separate(b, a)!.distance, read.distance, 1e-11);
          assert.equal(separate(a, b, read.distance + 1e-6)!.distance, read.distance);
          assert.equal(separate(a, b, read.distance - 1e-6), null);
        }
      });

  it("changes by the velocities of its two points along the normal", () => {
    const step = 1e-6;
    let smooth = 0;
    for (let trial = 0; trial < 200; ++trial) {
      const kinds = Object.values(ALL);
      const a = place(cylinder(between(0.02, 0.3), between(0.02, 0.2)), somewhere(0.25), turned());
      const b = place(kinds[Math.floor(between(0, kinds.length))]!(), somewhere(0.25), turned());
      const read = separate(a, b)!;
      const velocity = somewhere(1), spin = AutoMovieGeometryVector3.normalize(somewhere(1)), rate = between(-1, 1);
      const moved = (time: number): number => separate(a, place(b.solid, AutoMovieGeometryVector3.add(b.position, AutoMovieGeometryVector3.scale(velocity, time)),
        AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.prepareAxisAngle(spin)(rate * time * 180 / Math.PI), b.rotation)))!.distance;
      const after = (moved(step) - read.distance) / step, before = (read.distance - moved(-step)) / step;
      // Two ways out of one depth make a kink, which has no single slope.
      if (Math.abs(after - before) > 1e-3) continue;
      ++smooth;
      const arm = AutoMovieGeometryVector3.subtract(read.pointB, b.position);
      near(AutoMovieGeometryVector3.dot(read.normal, AutoMovieGeometryVector3.add(velocity, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.scale(spin, rate), arm))), (after + before) / 2, 1e-4);
    }
    assert.ok(smooth > 180, `${smooth} of 200 are smooth`);
  });

  it("reads parallel rollers at the middle of what they face", () => {
    const read = separate(place(cylinder(0.4, 0.1)), place(cylinder(0.2, 0.05), at(0.5, 0.3, 0)))!;
    near(read.distance, 0.35);
    nearPoint(read.pointA, at(0.1, 0.25, 0));
    nearPoint(read.pointB, at(0.45, 0.25, 0));
    assert.equal(read.only, false);
  });

  it("reads crossed rollers at the one place where they are nearest", () => {
    const read = separate(place(cylinder(0.4, 0.1)), place(cylinder(0.4, 0.05), at(0, 0.1, 0.2), about(0, 0, 1, 90)))!;
    near(read.distance, 0.05);
    nearPoint(read.normal, at(0, 0, 1));
    nearPoint(read.pointA, at(0, 0.1, 0.1));
    assert.equal(read.only, true);
  });

  for (const lift of [0.2, 0, -0.01])
    it(`reads a barrel that stands ${lift} over a table at the middle of its end`, () => {
      const read = separate(place(box(0.5, 0.5, 0.5)), place(cylinder(0.3, 0.1), at(0.2, 0.8 + lift, 0.1)))!;
      near(read.distance, lift);
      nearPoint(read.normal, at(0, 1, 0));
      nearPoint(read.pointA, at(0.2, 0.5, 0.1));
      assert.equal(read.only, false);
    });

  it("reads a barrel that leans at the one place of its rim that is lowest", () => {
    const angle = 20 * Math.PI / 180;
    const a = place(box(0.5, 0.5, 0.5)), b = place(cylinder(0.3, 0.1), at(0, 1, 0), about(0, 0, 1, 20));
    const read = separate(a, b)!;
    // Down along its axis, then out along the disc.
    const lowest = at(0.3 * Math.sin(angle) - 0.1 * Math.cos(angle), 1 - 0.3 * Math.cos(angle) - 0.1 * Math.sin(angle), 0);
    near(read.distance, lowest.y - 0.5);
    nearPoint(read.pointB, lowest);
    assert.equal(read.only, true);
    verify(a, b, read);
  });

  it("reads a barrel that lies along a beam at the middle of the part on it", () => {
    const read = separate(place(box(0.3, 0.5, 0.1)), place(cylinder(0.4, 0.1), at(0.1, 0.65, 0), about(0, 0, 1, 90)))!;
    near(read.distance, 0.05);
    nearPoint(read.pointA, at(0, 0.5, 0));
    assert.equal(read.only, false);
  });

  it("takes a pin out of its hole's axis by the shorter way, and tells that several are as short", () => {
    const pin = place(cylinder(0.3, 0.1)), sleeve = place(cylinder(0.3, 0.05));
    const read = separate(pin, sleeve)!;
    near(read.distance, -0.15);
    near(read.normal.y, 0);
    assert.equal(read.only, false);
    const short = separate(place(cylinder(0.02, 0.1)), place(cylinder(0.02, 0.05)))!;
    near(short.distance, -0.04);
    near(Math.abs(short.normal.y), 1);
    assert.equal(short.only, false);
  });

  it("reads a hull without a volume as the face, the line or the point that it is", () => {
    const ball = place(sphere(0.1), at(0.5, 0.5, 0.4));
    const hull = (points: IAutoMovieVector3[]): IPlaced => place(other({ ...base, kind: "hull", points }, points, 0));
    near(separate(hull([at(0, 0, 0), at(1, 0, 0), at(0, 1, 0), at(1, 1, 0)]), ball)!.distance, 0.3);
    near(separate(hull([at(0, 0, 0), at(0.5, 0, 0), at(1, 0, 0), at(0.2, 0, 0)]), ball)!.distance, Math.hypot(0.5, 0.4) - 0.1);
    near(separate(hull([at(0.5, 0.5, 0), at(0.5, 0.5, 0), at(0.5, 0.5, 0), at(0.5, 0.5, 0)]), ball)!.distance, 0.3);
  });
});
