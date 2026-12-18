import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieModelShapeNet,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelChord } from "./IModelChord";
import { crossModelOutline } from "./crossModelOutline";
import { formModelNet } from "./formModelNet";

function mesh(shape: IAutoMovieModelShapeNet): IAutoMovieMesh {
  const { solids, drawn } = formModelNet(shape);
  assert.equal(solids.length, 0);
  assert.ok(drawn !== null && drawn.type === "mesh");
  return drawn.mesh;
}

function vertices({ positions }: IAutoMovieMesh): IAutoMovieVector3[] {
  return Array.from(
    { length: positions.length / 3 },
    (_: unknown, i: number): IAutoMovieVector3 => ({
      x: positions[3 * i]!,
      y: positions[3 * i + 1]!,
      z: positions[3 * i + 2]!,
    }),
  );
}

/** Signed volume of a mesh wound outward. */
function volume(value: IAutoMovieMesh): number {
  const at: IAutoMovieVector3[] = vertices(value);
  let sum: number = 0;
  for (let i: number = 0; i < value.indices!.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(
      (k: number): IAutoMovieVector3 => at[value.indices![i + k]!]!,
    ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    sum +=
      a.x * (b.y * c.z - b.z * c.y) +
      a.y * (b.z * c.x - b.x * c.z) +
      a.z * (b.x * c.y - b.y * c.x);
  }
  return sum / 6;
}

/** Centres of the strips, one for each run of `size` vertices. */
function centres(value: IAutoMovieMesh, size: number): IAutoMovieVector3[] {
  const at: IAutoMovieVector3[] = vertices(value);
  return Array.from({ length: at.length / size }, (_: unknown, i: number) => {
    const own: IAutoMovieVector3[] = at.slice(i * size, (i + 1) * size);
    const mean = (axis: "x" | "y" | "z"): number =>
      own.reduce((sum, point): number => sum + point[axis], 0) / size;
    return { x: mean("x"), y: mean("y"), z: mean("z") };
  });
}

/** Vertices of a strip between two points: four sides and two ends. */
const STRIP: number = 24;

describe("formModelNet", () => {
  const net: IAutoMovieModelShapeNet.IMesh = {
    type: "net",
    corners: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 0.5 },
      { x: 0, y: 0.4 },
    ],
    pitch: 0.12,
    width: 0.004,
    depth: 0.002,
    lap: 0.003,
  };

  it("lays strings on every edge, never farther apart than the pitch", () => {
    const strings: IAutoMovieVector3[] = centres(mesh(net), STRIP);
    const columns = strings.filter(({ z }): boolean => z > 0);
    const rows = strings.filter(({ z }): boolean => z < 0);
    assert.ok(nclose(columns[0]!.x, 0) && nclose(columns.at(-1)!.x, 1));
    assert.ok(nclose(rows[0]!.y, 0) && nclose(rows.at(-1)!.y, 0.45));
    for (const [list, axis] of [
      [columns, "x"],
      [rows, "y"],
    ] as const)
      list
        .slice(1)
        .forEach((string, i): void =>
          assert.ok(string[axis] - list[i]![axis] <= net.pitch),
        );
    // The right edge is the longer one, and one string fewer would not reach it.
    assert.ok(0.5 / (rows.length - 1) <= net.pitch);
    assert.ok(0.5 / (rows.length - 2) > net.pitch);
  });

  it("closes every string and laps the columns before the rows", () => {
    const value: IAutoMovieMesh = mesh({ ...net, corners: net.corners });
    const strings: IAutoMovieVector3[] = centres(value, STRIP);
    for (const { z } of strings) assert.ok(nclose(Math.abs(z), 0.0015));
    const columns: number = strings.filter(({ z }): boolean => z > 0).length;
    const rows: number = strings.length - columns;
    const high: number = Array.from(
      { length: columns },
      (_: unknown, i: number): number => 0.4 + (0.1 * i) / (columns - 1),
    ).reduce((a, b): number => a + b, 0);
    const wide: number = Array.from(
      { length: rows },
      (_: unknown, i: number): number => Math.hypot(1, (0.1 * i) / (rows - 1)),
    ).reduce((a, b): number => a + b, 0);
    assert.ok(
      nclose(volume(value), (high + wide) * net.width * net.depth, 1e-12),
    );
  });

  it("ends a racket's strings on the ellipse and lowers the ends of its rows", () => {
    const radii = { x: 0.11, y: 0.15 };
    const value: IAutoMovieMesh = mesh({
      type: "net",
      outline: [{ center: { x: 0, y: 0 }, radii, from: 0, to: 360, segments: 64 }],
      columns: 16,
      rows: 19,
      width: 0.0013,
      depth: 0.0013,
      lap: -0.0013,
      seat: { length: 0.006, depth: 0.003 },
    });
    const at: IAutoMovieVector3[] = vertices(value);
    assert.equal(at.length, 16 * STRIP + 19 * (4 * 4 * 3 + 8));
    // The two flat ends of each column.
    for (let i: number = 0; i < 16; ++i)
      for (const face of [0, STRIP - 4]) {
        const end = at.slice(i * STRIP + face, i * STRIP + face + 4);
        const x: number = (end[0]!.x + end[1]!.x + end[2]!.x + end[3]!.x) / 4;
        assert.ok(nclose((x / radii.x) ** 2 + (end[0]!.y / radii.y) ** 2, 1));
      }
    const rows: IAutoMovieVector3[] = at.slice(16 * STRIP);
    const z: number[] = rows.map((point): number => point.z);
    assert.ok(nclose(Math.max(...z), 0.0013));
    assert.ok(nclose(Math.min(...z), -0.003));
    for (const point of rows)
      assert.ok((point.x / radii.x) ** 2 + (point.y / radii.y) ** 2 < 1.01);
  });

  it("refuses an inward corner and a row shorter than its seats", () => {
    const corners = [...net.corners];
    corners[2] = { x: 0.2, y: 0.1 };
    assert.throws(() => formModelNet({ ...net, corners }), /not convex/);
    const bed: IAutoMovieModelShapeNet.IBed = {
      type: "net",
      outline: net.corners,
      columns: 1,
      rows: 1,
      width: 0.001,
      depth: 0.001,
      seat: { length: 0.5, depth: 0.001 },
    };
    assert.throws(() => formModelNet(bed), /too short/);
  });
});

describe("crossModelOutline", () => {
  it("meets a half ellipse on its arc and on its straight side", () => {
    const chords: IModelChord[] = crossModelOutline(
      [{ center: { x: 1, y: 2 }, radii: { x: 2, y: 1 }, from: 0, to: 180, segments: 3 }],
      3,
    );
    assert.deepEqual(
      chords.map(({ at }): boolean => at > -1 && at < 3),
      [true, true, true],
    );
    chords.forEach(({ at, low, high }, i): void => {
      assert.ok(
        vclose(
          { x: at, y: low, z: high },
          { x: i, y: 2, z: 2 + Math.sqrt(1 - ((i - 1) / 2) ** 2) },
          1e-12,
        ),
      );
    });
  });
});
