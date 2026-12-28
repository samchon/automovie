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

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { createRandom } from "../counter-random/createRandom";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import { createSurfaceGap } from "./createSurfaceGap";
import { createSurfaceGapWorkspace } from "./createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "./prepareSurfaceGap";
import { readSurfaceGap } from "./readSurfaceGap";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = { id: "solid", material: "wood", transform: { position: at(0, 0, 0), rotation: STILL } };
const place = (position: IAutoMovieVector3 = at(0, 0, 0), rotation: IAutoMovieQuaternion = STILL): IAutoMovieRigidTransform => ({ position, rotation });
const about = (x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion => Q.prepareAxisAngle(at(x, y, z))(degrees);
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
  nearPoint(out.pointB, V.add(out.pointA, V.scale(out.normal, out.distance)));
  near(V.length(out.normal), 1);
  return out;
}
const near = (actual: number, expected: number, tolerance: number = 1e-9): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number = 1e-7): void => near(V.distance(actual, expected), 0, tolerance);

const BOX = mesh([{ middle: at(0, 0, 0), half: at(0.5, 0.5, 0.5) }]);

describe("readSurfaceGap", () => {
  it("reads a box in triangles as the same box without them, apart and in each other", () => {
    const random = createRandom("00112233445566778899");
    let drawn = 0, inside = 0;
    const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
    const spot = (size: number): IAutoMovieVector3 => at(between(-size, size), between(-size, size), between(-size, size));
    for (let trial = 0; trial < 60; ++trial) {
      const a = [box(0.2, 0.1, 0.15), sphere(0.2), cylinder(0.2, 0.1)][trial % 3]!;
      const placeA = place(spot(0.9), Q.prepareAxisAngle(V.normalize(spot(1)))(between(-180, 180)));
      const whole = gap(a, placeA, box(0.5, 0.5, 0.5), place())!, drawnBox = gap(a, placeA, BOX, place())!;
      if (whole.distance < 0) ++inside;
      if (whole.distance >= 0) {
        near(drawnBox.distance, whole.distance);
        nearPoint(drawnBox.normal, whole.normal, 1e-6);
        nearPoint(drawnBox.pointA, whole.pointA, 1e-6);
      } else {
        // The shift does part them, so it is no shorter than the least one.
        assert.ok(drawnBox.distance <= whole.distance + 1e-7, `${drawnBox.distance} is less than ${whole.distance}`);
        const parted = place(V.subtract(placeA.position, V.scale(drawnBox.normal, 1e-6 - drawnBox.distance)), placeA.rotation);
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
      const placeA = place(spot(0.4), Q.prepareAxisAngle(V.normalize(spot(1)))(between(-180, 180)));
      const work = createSurfaceGapWorkspace([one]), out = createSurfaceGap();
      let walks = 0, { mode } = work;
      Object.defineProperty(work, "mode", { get: () => mode, set: (next: typeof mode) => { mode = next; ++walks; } });
      assert.ok(readSurfaceGap(one, placeA, one, place(), Infinity, work, out));
      if (out.distance >= 0) continue;
      ++parted;
      all += walks;
      most = Math.max(most, walks);
      depth -= out.distance;
      const free = place(V.subtract(placeA.position, V.scale(out.normal, 1e-6 - out.distance)), placeA.rotation);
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
      const from = place(V.add(still.position, at(0, lift, 0)), still.rotation);
      const read = gap(cylinder(0.2, 0.1), from, BOX, place())!;
      const velocity = at(0.3, -1, 0.2);
      const after = gap(cylinder(0.2, 0.1), place(V.add(from.position, V.scale(velocity, step)), from.rotation), BOX, place())!;
      // A rim of a tenth of a metre bends the gap by half the step over that radius.
      near((after.distance - read.distance) / step, -V.dot(read.normal, velocity), 5e-4);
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
