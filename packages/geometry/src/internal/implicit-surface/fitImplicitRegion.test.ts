import type { IAutoMovieImplicitRegion, IAutoMovieMeshContact } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { readArrayArchive } from "../array-archive/readArrayArchive";
import { writeArrayArchive } from "../array-archive/writeArrayArchive";
import { carryFittedContact } from "./carryFittedContact";
import { evaluateHermiteField } from "./evaluateHermiteField";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";

/** Points spread over a sphere of 0.05 m, on a grid of 2^-20 m, so that a shift by whole metres is exact. */
const COUNT: number = 40;
const CLOUD: number[] = [];
const OUTWARD: number[] = [];
for (let k: number = 0; k < COUNT; ++k) {
  const y: number = 1 - (2 * (k + 0.5)) / COUNT;
  const ring: number = Math.sqrt(1 - y * y);
  const angle: number = k * Math.PI * (3 - Math.sqrt(5));
  const normal: number[] = [ring * Math.cos(angle), y, ring * Math.sin(angle)];
  OUTWARD.push(...normal);
  CLOUD.push(...normal.map((value) => Math.round(value * 0.05 * 2 ** 20) / 2 ** 20));
}
const fitCloud = (
  positions: readonly number[], segment: readonly number[] | null, samples: number,
): IAutoMovieImplicitRegion | null => fitImplicitRegion(
  positions, OUTWARD, Array.from({ length: COUNT }, (_, vertex) => vertex), segment, [false, false], samples,
);

test("a cloud far from the origin keeps its samples and its field", (): void => {
  const shift: readonly number[] = [1024, -2048, 512];
  // Fewer samples than points, so another choice of samples gives another field.
  const [near, far] = [CLOUD, CLOUD.map((value, at) => value + shift[at % 3]!)].map((one) => fitCloud(one, null, 20)!);
  assert.equal(near!.centres.length, 60);
  assert.deepEqual(far!.centres, near!.centres.map((value, at) => value + shift[at % 3]!));
  // The system reads differences of the centres alone, and those have the same bits.
  assert.deepEqual([far!.alphas, far!.betas], [near!.alphas, near!.betas]);
  // The middle of the centres is a sum of 20 shares, each rounded at 2048 m by at most 2^-42 m.
  const rounding: number = 2 * 20 * 2 ** -42 * Math.sqrt(3);
  assert.ok(Math.abs(far!.radius - near!.radius) < rounding, `${far!.radius} against ${near!.radius}`);
  for (const [at, value] of near!.bounds.entries())
    assert.ok(Math.abs(far!.bounds[at]! - value - shift[at % 3]!) < 2 * rounding);
});

test("a cloud without a solution or a finite scale gives no region", (): void => {
  assert.ok(fitCloud(CLOUD, [0, 0, 0, 0, 0, 0.01], COUNT) !== null);
  // The value and the slope of a field about its only centre are zero, so its system is all zero.
  assert.equal(fitCloud(CLOUD, null, 1), null);
  assert.equal(fitCloud(CLOUD.map((_, at) => CLOUD[at % 3]!), null, COUNT), null);
  // The squares and the cubes of its distances overflow.
  assert.equal(fitCloud(CLOUD.map((value) => value * 1e200), null, COUNT), null);
  // The cloud is the first one, and only its distance from the segment overflows.
  assert.equal(fitCloud(CLOUD, [1.5e308, 1.5e308, 0, 1.5e308, 1.5e308, 1], COUNT), null);
});

/** A capped tube along x, or a frustum with another radius at its far end, and the closed surface that its cut leaves. */
function revolved(far: number, scales: readonly number[] = [1, 1, 1], bulge: number = 0) {
  const [rings, around, half, near, cut] = [41, 32, 0.1, 0.03, 0.05];
  const positions: number[] = [];
  const normals: number[] = [];
  /** A place on the surface before it is scaled, and its normal after. */
  const place = (x: number, angle: number): readonly [number[], number[]] => {
    const share: number = (x + half) / (2 * half);
    const sine = Math.sin(Math.PI * share);
    const swell: number = 1 + bulge * sine * sine;
    const radius: number = (near + (far - near) * share) * swell;
    const slope: number = ((far - near) * swell +
      (near + (far - near) * share) * bulge * Math.PI * Math.sin(2 * Math.PI * share)) / (2 * half);
    const normal: number[] = [-slope, Math.cos(angle), Math.sin(angle)].map((value, k) => value / scales[k]!);
    const length: number = Math.hypot(...normal);
    return [
      [x, radius * Math.cos(angle), radius * Math.sin(angle)].map((value, k) => value * scales[k]!),
      normal.map((value) => value / length),
    ];
  };
  for (let ring: number = 0; ring < rings; ++ring)
    for (let at: number = 0; at < around; ++at) {
      const [point, normal] = place(-half + (2 * half * ring) / (rings - 1), (2 * Math.PI * at) / around);
      positions.push(...point);
      normals.push(...normal);
    }
  return {
    positions, normals, place, cut, end: half * (1 - 2 * cut),
    vertices: Array.from({ length: rings * around }, (_, vertex) => vertex),
    segment: [-half * scales[0]!, 0, 0, half * scales[0]!, 0, 0],
  };
}

/** The distance from a place to a zero of the field that short steps down its slope reach, 0.05 m at most. */
function strayOf(field: IAutoMovieImplicitRegion, point: readonly number[]): number {
  const gradient: Float64Array = new Float64Array(3);
  const at: [number, number, number] = [point[0]!, point[1]!, point[2]!];
  for (let step: number = 0; step < 200; ++step) {
    const value: number = evaluateHermiteField(field, ...at, gradient);
    const slope: number = Math.hypot(...gradient);
    const way: number = Math.max(-1e-3, Math.min(1e-3, value / slope));
    for (let k: number = 0; k < 3; ++k) at[k] = at[k]! - (way * gradient[k]!) / slope;
    if (Math.abs(way) < 1e-9) return Math.hypot(...at.map((value, k) => value - point[k]!));
  }
  throw new Error("The independent projection did not converge.");
}

test("the distance at the vertices left out stands for the whole closed surface", (): void => {
  for (const [name, far] of [["capsule", 0.03], ["frustum", 0.045]] as const)
    for (const samples of [25, 50, 100, 200]) {
      const shape = revolved(far);
      const field: IAutoMovieImplicitRegion = fitImplicitRegion(
        shape.positions, shape.normals, shape.vertices, shape.segment, [true, true], samples, shape.cut,
      )!;
      const kept: number[] = shape.vertices.filter((vertex) => Math.abs(shape.positions[3 * vertex]!) < shape.end);
      const measured: number = AutoMovieGeometryImplicitSkinning.measureRegion(field, shape.positions, kept);
      const left: number = Math.max(...kept.map((vertex) =>
        strayOf(field, shape.positions.slice(3 * vertex, 3 * vertex + 3))));
      // The surface between the vertices, from one rim of the cut to the other.
      let surface: number = 0;
      for (let i: number = 0; i <= 45; ++i)
        for (let j: number = 0; j < 40; ++j)
          surface = Math.max(surface, strayOf(field, shape.place(shape.end * (i / 22.5 - 1), (2 * Math.PI * (j + 0.5)) / 40)[0]));
      const title: string = `${name} of ${samples}: ${measured}, ${left}, ${surface}`;
      // Two walks with other steps down the same slope end a share of the distance apart.
      assert.ok(Math.abs(measured - left) < 0.05 * left, title);
      assert.ok(surface < 2 * measured && measured < 2 * surface, title);
    }
});

test("an archived field refits edited vertices and normals and restores the original reader on undo", (): void => {
  const first = revolved(0.03);
  const fit = (shape: ReturnType<typeof revolved>): IAutoMovieImplicitRegion =>
    AutoMovieGeometryImplicitSkinning.fitRegion(
      shape.positions, shape.normals, shape.vertices, shape.segment, [true, true], 50, shape.cut,
    )!;
  const archive = (field: IAutoMovieImplicitRegion): IAutoMovieImplicitRegion => {
    const maximumBytes = 1 << 20;
    const bytes = writeArrayArchive({ document: field, maximumBytes });
    const decoded = readArrayArchive({ bytes, maximumArrayBytes: maximumBytes }).document as IAutoMovieImplicitRegion;
    assert.deepEqual(decoded, field);
    assert.deepEqual(writeArrayArchive({ document: decoded, maximumBytes }), bytes);
    return decoded;
  };
  const original = archive(fit(first));
  assert.deepEqual(original.fit, { segment: first.segment, joined: [true, true], samples: 50, cut: first.cut });
  assert.deepEqual(archive(fitCloud(CLOUD, null, 20)!).fit,
    { segment: null, joined: [false, false], samples: 20, cut: 0 });
  const vertexRegions = first.vertices.map(() => 0);
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const rest = [{ bone: "axis", worldPosition: { x: 0, y: 0, z: 0 }, localRotation: rotation, worldRotation: rotation }];
  const contact: IAutoMovieMeshContact = {
    regions: [original], vertexRegions, carriers: ["axis"], pairs: [], clearance: 0,
  };
  const index = prepareImplicitRegionIndex({
    regions: contact.regions, vertexRegions, restPositions: first.positions, restNormals: first.normals,
  });
  const source = { contact, index, rest, positions: first.positions, normals: first.normals };
  const change = ({ positions, normals }: Pick<ReturnType<typeof revolved>, "positions" | "normals">) =>
    carryFittedContact(source, { mesh: { positions, normals, indices: null }, rest });
  const edits = [0, 1, 2].flatMap((axis) =>
    [0.8, 0.9, 1.1, 1.25].map((scale) => revolved(0.03, [0, 1, 2].map((k) => k === axis ? scale : 1))));
  for (const bulge of [-0.2, -0.1, 0.1, 0.2]) edits.push(revolved(0.03, [1, 1, 1], bulge));
  edits.push({ ...first, normals: first.normals.map((v, i) => i % 3 === 0 ? 0.6 : 0.8 * v) });
  const before = index.gridOf(0);
  for (const shape of edits) {
    const changed = change(shape);
    const field = changed.contact.regions[0]!;
    assert.notEqual(field, original);
    const fresh = fit(shape);
    assert.deepEqual(field, fresh);
    const grid = changed.index.gridOf(0);
    assert.equal(changed.index.gridOf(0), grid);
    const expected = prepareImplicitRegionIndex({
      regions: [fresh], vertexRegions, restPositions: shape.positions, restNormals: shape.normals,
    }).gridOf(0);
    for (const x of [-0.04, 0, 0.04])
      assert.equal(grid(x, 0.03, 0), expected(x, 0.03, 0));
    assert.equal(change(first).index.gridOf(0), before);
  }
  assert.throws(() => change({ ...first, positions: first.positions.map(() => 0) }), /Cannot fit edited contact region 0/);
  assert.equal(change({ positions: [...first.positions], normals: [...first.normals] }).index, index);
  assert.equal(index.gridOf(0), before);
});

test("a field walk visits only requested points and stops at a stationary nonzero value", (): void => {
  // Two equal cubic terms at -1 and 1 cancel their gradients at the origin.
  const region: IAutoMovieImplicitRegion = {
    centres: [-1, 0, 0, 1, 0, 0], alphas: [1, 1], betas: [0, 0, 0, 0, 0, 0],
    bounds: [-2, -1, -1, 2, 1, 1], radius: 1,
  };
  const measure = AutoMovieGeometryImplicitSkinning.measureRegion;
  let reads = 0;
  const points = { length: 6, get 0() { ++reads; return 0; }, 1: 0, 2: 0,
    get 3(): number { throw new Error("unrequested point"); }, 4: 1, 5: 1 };
  assert.equal(measure(region, points, []), 0);
  assert.equal(reads, 0);
  assert.equal(measure(region, points, [0, 1]), Infinity);
  assert.equal(reads, 1);
  // 3 r x vanishes on the yz plane. A point 2 cm away approaches that plane.
  const plane = { ...region, centres: [0, 0, 0], alphas: [0], betas: [1, 0, 0] };
  const distance = measure(plane, [0.02, 1, 0], [0]);
  assert.ok(Math.abs(distance - 0.02) < 1e-6);
});

test("a region without a stated cut ends at the joint itself, closed by a flat cap on its plane", (): void => {
  // An open tube of 0.03 m along x. Its middle ring lies on the joint.
  const [rings, around, radius]: number[] = [21, 16, 0.03];
  const positions: number[] = [];
  const normals: number[] = [];
  for (let ring: number = 0; ring < rings!; ++ring)
    for (let at: number = 0; at < around!; ++at) {
      const angle: number = (2 * Math.PI * at) / around!;
      positions.push((ring - 10) / 100, radius! * Math.cos(angle), radius! * Math.sin(angle));
      normals.push(0, Math.cos(angle), Math.sin(angle));
    }
  const vertices: number[] = Array.from({ length: rings! * around! }, (_, vertex) => vertex);
  const gradient: Float64Array = new Float64Array(3);
  for (const side of [-1, 1]) {
    // The region lies on the given side of the joint, which is the start or the end of its segment.
    const segment: number[] = side > 0 ? [0, 0, 0, 0.1, 0, 0] : [-0.1, 0, 0, 0, 0, 0];
    const field: IAutoMovieImplicitRegion = fitImplicitRegion(
      positions, normals, vertices, segment, [side > 0, side < 0], 60,
    )!;
    const cap: number[][] = [];
    for (let at: number = 0; at < field.centres.length; at += 3) {
      const [x, y, z] = [field.centres[at]!, field.centres[at + 1]!, field.centres[at + 2]!];
      // The nearest ring that is kept lies a centimetre before the joint.
      if (Math.abs(x) < 1e-12) cap.push([x, y, z]);
      else assert.ok(side * x > 0.01 - 1e-12, `a centre at ${x}`);
    }
    assert.ok(cap.some(([, y, z]) => Math.hypot(y!, z!) < 1e-12), "the middle of the end is closed");
    for (const [x, y, z] of cap) {
      assert.ok(Math.hypot(y!, z!) <= radius! + 1e-12);
      assert.ok(Math.abs(evaluateHermiteField(field, x!, y!, z!, gradient)) < 1e-9);
      // The way out of the region leads across the joint.
      assert.ok(Math.hypot(gradient[0]! + side, gradient[1]!, gradient[2]!) < 1e-6);
    }
  }
});
