import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieSweep,
  IAutoMovieSweepSection,
  IAutoMovieVector3,
} from "@automovie/interface";

import { meshSweep } from "./meshSweep";
import { prepareSweepSpine } from "./prepareSweepSpine";

/** A 2 m square section in metres. */
const square = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

const place = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

function round(radius: number): IAutoMovieSweepSection {
  return {
    type: "superellipse", right: radius, left: radius, up: radius, down: radius,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
  };
}

function sweep(
  section: IAutoMovieSweepSection,
  points: IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  more: Partial<IAutoMovieSweep> = {},
): IAutoMovieSweep {
  return { spine: { points, normal }, stations: [{ at: 0, section }], ...more };
}

function polygon(size: number): IAutoMovieSweepSection {
  return { type: "polygon", points: square.map(({ x, y }) => ({ x: x * size, y: y * size })) };
}

function drawn(props: IAutoMovieMeshSweep.IProps): IAutoMovieMesh {
  const result = meshSweep(props);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function corners(mesh: IAutoMovieMesh): IAutoMovieVector3[] {
  return Array.from({ length: mesh.positions.length / 3 }, (_, i) =>
    place(mesh.positions[3 * i]!, mesh.positions[3 * i + 1]!, mesh.positions[3 * i + 2]!));
}

/** Enclosed volume by the divergence theorem: the sum of each triangle's origin tetrahedron. */
function volume(mesh: IAutoMovieMesh): number {
  const points: IAutoMovieVector3[] = corners(mesh);
  let sum: number = 0;
  for (let k: number = 0; k < mesh.indices!.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((i) => points[mesh.indices![k + i]!]!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    sum += a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x);
  }
  return sum / 6;
}

const near = (a: number, b: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} against ${b}`);

describe("meshSweep", () => {
  test("draws a ring of a circle on a circle within the stated deviation", () => {
    const points: IAutoMovieVector3[] = Array.from({ length: 33 }, (_, k) =>
      place(Math.cos((k * Math.PI) / 32), Math.sin((k * Math.PI) / 32), 0));
    const mesh = drawn({
      sweep: sweep(round(0.1), points, place(0, 0, 1), {
        spine: { points, normal: place(0, 0, 1), tangents: { start: place(0, 1, 0), end: place(0, -1, 0) } },
      }),
      deviation: 1e-4, caps: false, shading: "smooth",
    });
    const off = ({ x, y, z }: IAutoMovieVector3): number => Math.abs(Math.hypot(Math.hypot(x, y) - 1, z) - 0.1);
    const at: IAutoMovieVector3[] = corners(mesh);
    let worst: number = Math.max(...at.map(off));
    for (let k: number = 0; k < mesh.indices!.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((i) => at[mesh.indices![k + i]!]!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      worst = Math.max(worst, off(place((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3)));
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const)
        worst = Math.max(worst, off(place((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)));
    }
    assert.ok(worst <= 1e-4, `${worst}`);
  });

  test("encloses the section times the spine length, less its hole", () => {
    const up: IAutoMovieVector3[] = [place(0, 0, 0), place(0, 2, 0)];
    near(volume(drawn({ sweep: sweep(polygon(1), up, place(1, 0, 0)) })), 8);
    const pipe: IAutoMovieSweep = sweep(polygon(1), up, place(1, 0, 0), {
      stations: [{ at: 0, section: polygon(1), holes: [polygon(0.5)] }],
    });
    // 4 m² less 1 m² over 2 m.
    near(volume(drawn({ sweep: pipe })), 6);
  });

  test("runs straight between sections, and a scale swells a rim", () => {
    const up: IAutoMovieVector3[] = [place(0, 0, 0), place(0, 0, 1)];
    const waist: IAutoMovieSweep = sweep(polygon(1), up, place(1, 0, 0), {
      stations: [{ at: 0, section: polygon(1) }, { at: 0.5, section: polygon(0.5) }, { at: 1, section: polygon(1) }],
    });
    // Two frustums: h / 3 (A + B + √(A B)) with 4 m² and 1 m² over half a metre.
    near(volume(drawn({ sweep: waist })), 2 * (0.5 / 3) * (4 + 1 + 2));
    const rim: IAutoMovieSweep = sweep(polygon(1), up, place(1, 0, 0), {
      scale: [{ at: 0, value: 1 }, { at: 0.9, value: 1 }, { at: 1, value: 1.2 }],
    });
    near(Math.max(...corners(drawn({ sweep: rim })).map(({ x }) => x)), 1.2);
    near(volume(drawn({ sweep: rim })), 0.9 * 4 + (0.1 / 3) * (4 + 5.76 + 4.8));
  });

  test("mitres the corners of a rail and keeps its whole section", () => {
    const points: IAutoMovieVector3[] = [place(0, 0, 0), place(3, 0, 0), place(3, 2, 0)];
    const rail: IAutoMovieSweep = sweep(polygon(0.1), points, place(0, 0, 1), {
      spine: { points, normal: place(0, 0, 1), corners: "mitred" },
    });
    const mesh = drawn({ sweep: rail });
    // Mitred lengths balance outside and inside, so the volume is the section times 5 m.
    near(volume(mesh), 0.04 * 5);
    const corner: IAutoMovieVector3[] = corners(mesh).filter(({ x, y }) => x > 2.5 && y < 0.5);
    for (const { x, y } of corner) near(x - 3, -y);
  });

  test("hands a tail to its joints from root to tip", () => {
    const names: string[] = Array.from({ length: 20 }, (_, k) => `tail${k}`);
    const mesh = drawn({
      sweep: sweep(round(0.05), Array.from({ length: 20 }, (_, k) => place(0, 0, 0.05 * k)), place(1, 0, 0), {
        scale: [{ at: 0, value: 1 }, { at: 1, value: 0.2 }],
      }),
      joints: { names, stations: names.map((_, k) => ({ at: k / 19, weights: names.map((__, j) => (j === k ? 1 : 0)) })) },
    });
    const { influences = 4, joints, boneIndices, weights } = mesh.skin!;
    assert.deepEqual(joints, names);
    for (const [i, { z }] of corners(mesh).entries()) {
      const own: number[] = Array.from({ length: influences }, (_, s) => weights[i * influences + s]!);
      near(own.reduce((a, b) => a + b, 0), 1);
      const joint: number = own.reduce((sum, w, s) => sum + w * boneIndices[i * influences + s]!, 0);
      near(joint, z / 0.05, 1e-9);
    }
  });

  test("draws a bend tighter than its section and names the place and the size that fits", () => {
    const points: IAutoMovieVector3[] = Array.from({ length: 17 }, (_, k) =>
      place(0.1 * Math.cos((k * Math.PI) / 16), 0.1 * Math.sin((k * Math.PI) / 16), 0));
    const spine = { points, normal: place(0, 0, 1), tangents: { start: place(0, 1, 0), end: place(0, -1, 0) } };
    const bent = (radius: number): ReturnType<typeof meshSweep> =>
      meshSweep({ sweep: sweep(round(radius), points, place(0, 0, 1), { spine }) });
    assert.ok(bent(0.095).success);
    const folded = bent(0.2);
    assert.ok(!folded.success && folded.value);
    const { path, value, reason } = folded.errors[0]!;
    assert.equal(path, "$input.sweep.spine");
    assert.ok(typeof value === "number" && value >= 0 && value < 1);
    // A section of 0.2 m on a bend of 0.1 m fits at half of its size.
    near(Number(/where ([\d.]+) of its size fits/.exec(reason)![1]), 0.5, 0.01);
  });

  test("runs its texture in metres along the spine and rebuilds alike", () => {
    const props: IAutoMovieMeshSweep.IProps = { sweep: sweep(polygon(0.1), [place(0, 0, 0), place(2, 0, 0), place(2, 2, 0)], place(0, 0, 1)) };
    assert.deepEqual(drawn(props), drawn(props));
    const mesh = drawn({ sweep: sweep(polygon(0.5), [place(0, 0, 0), place(0, 0, 3)], place(1, 0, 0)) });
    assert.equal(mesh.uvs!.length, (mesh.positions.length / 3) * 2);
    near(Math.max(...Array.from(mesh.uvs!).filter((_, i) => i % 2 === 1)), 3);
  });

  test("draws a path that turns back and one with a doubled point, and tells the point", () => {
    for (const [heights, at] of [[[0, 3, 1], 1], [[0, 1, 1, 3], 2]] as const) {
      const result = meshSweep({ sweep: sweep(polygon(1), heights.map((z) => place(0, 0, z)), place(1, 0, 0)) });
      assert.ok(result.value);
      assert.deepEqual(result.warnings?.map(({ path }) => path), [`$input.spine.points[${at}]`]);
    }
  });

  test("refuses what gives no form at its own place", () => {
    const base: IAutoMovieSweep = sweep(polygon(1), [place(0, 0, 0), place(0, 0, 1)], place(1, 0, 0));
    for (const [props, path, reason] of [
      [{ sweep: { ...base, spine: { ...base.spine, points: [place(0, 0, 0)] } } }, "$input.spine.points", /at least two points/],
      [{ sweep: { ...base, spine: { ...base.spine, points: [place(0, 0, 0), place(0, 0, 0)] } } }, "$input.spine.points", /all coincide/],
      [{ sweep: base, rows: [0, 0.5] }, "$input.rows", /must run from 0 to 1/],
      [{ sweep: base, rows: [0, 0.5, 0.5, 1] }, "$input.rows[2]", /row 2 must follow row 1/],
      [{ sweep: base, columns: 2 }, "$input.columns", /at least 3/],
      [{ sweep: { ...base, stations: [] } }, "$input.sweep.stations", /at least one station/],
      [{ sweep: { ...base, scale: [{ at: 0, value: 1 }, { at: 1, value: 0 }] } }, "$input.sweep.scale", /values must be positive/],
      [{ sweep: { ...base, stations: [...base.stations, { at: 0, section: polygon(1) }] } }, "$input.sweep.stations[1].at", /does not follow/],
      [{ sweep: { ...base, stations: [...base.stations, { at: 1, section: round(1) }] } }, "$input.sweep.stations", /polygon of 4 corners/],
      [{ sweep: { ...base, stations: [{ at: 0, section: { type: "polygon", points: square.slice(0, 2) } }] } }, "$input.sweep.stations", /at least three points/],
    ] satisfies [IAutoMovieMeshSweep.IProps, string, RegExp][]) {
      const result = meshSweep(props);
      assert.ok(!result.success && result.value === null);
      assert.equal(result.errors[0]!.path, path);
      assert.match(result.errors[0]!.reason, reason);
    }
  });

  test("prepareSweepSpine builds a mitred spine in one mitreRings pass and locates next via binary search", () => {
    const raw: IAutoMovieVector3[] = Array.from({ length: 64 }, (_, k) =>
      place(k * 0.5, (k % 2) * 0.2, 0),
    );
    let pointReads: number = 0;
    const points: IAutoMovieVector3[] = new Proxy(raw, {
      get: (target, key) => {
        if (typeof key === "string" && key !== "length" && /^\d+$/.test(key)) ++pointReads;
        return Reflect.get(target, key, target) as unknown;
      },
    });
    const prepared = prepareSweepSpine({ points, normal: place(0, 0, 1), corners: "mitred" });
    assert.ok(prepared.success);
    assert.equal(prepared.value.points.length, 64);
    assert.ok(prepared.value.next(prepared.value.points[32]!) !== null);
    assert.equal(prepared.value.next(prepared.value.points[0]!), null);
    assert.equal(prepared.value.next(prepared.value.points[63]!), null);
    // Pre-fix ran mitreRings twice over all 64 points (1012 element reads).
    assert.ok(pointReads <= 600, `expected <= 600 spine.points reads in single mitreRings pass, got ${pointReads}`);
  });
});
