import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieModelShapeTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { formModelTrack } from "./formModelTrack";

function mesh(shape: IAutoMovieModelShapeTrack): IAutoMovieMesh {
  const { solids, drawn } = formModelTrack(shape);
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

/** Asserts that every edge is run once in each direction. */
function closes({ indices }: IAutoMovieMesh): void {
  const edges: Set<string> = new Set();
  for (let i: number = 0; i < indices!.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const edge: string = `${indices![i + k]}>${indices![i + ((k + 1) % 3)]}`;
      assert.ok(!edges.has(edge));
      edges.add(edge);
    }
  for (const edge of edges)
    assert.ok(edges.has(edge.split(">").reverse().join(">")));
}

describe("formModelTrack", () => {
  // A rail 0.1 m wide and 0.12 m high, its top 0.5 m off the path.
  const section = [
    { x: 0.45, y: -0.12 },
    { x: 0.55, y: -0.12 },
    { x: 0.55, y: 0 },
    { x: 0.45, y: 0 },
  ];
  const straight: IAutoMovieModelShapeTrack = {
    type: "track",
    path: {
      points: [
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 1, z: 4 },
        { x: 0, y: 1, z: 10 },
      ],
      join: "straight",
    },
    section,
    segments: 4,
  };
  const loop: IAutoMovieModelShapeTrack = {
    ...straight,
    path: {
      points: [
        { x: 0, y: 1, z: 0 },
        { x: 10, y: 2, z: 0 },
        { x: 10, y: 3, z: 10 },
        { x: 0, y: 2, z: 10 },
      ],
      closed: true,
      tilt: [0, 20, 0, -20],
    },
    segments: 32,
  };

  it("encloses a straight rail's volume between two flat ends", () => {
    const value: IAutoMovieMesh = mesh(straight);
    closes(value);
    assert.ok(nclose(volume(value), 0.1 * 0.12 * 10, 1e-12));
    for (const { x, y, z } of vertices(value))
      assert.ok(
        x > 0.45 - 1e-9 &&
          x < 0.55 + 1e-9 &&
          y > 0.88 - 1e-9 &&
          y < 1 + 1e-9 &&
          z > -1e-9 &&
          z < 10 + 1e-9,
      );
  });

  it("faces outward whichever way the outline runs", () => {
    const value: IAutoMovieMesh = mesh({
      ...straight,
      section: [...section].reverse(),
    });
    assert.ok(nclose(volume(value), 0.1 * 0.12 * 10, 1e-12));
  });

  it("joins a closed rail to itself without an end", () => {
    const value: IAutoMovieMesh = mesh(loop);
    closes(value);
    assert.equal(vertices(value).length, 4 * 4 * 32);
    assert.ok(volume(value) > 0);
  });

  it("stands a section on every point of the path", () => {
    const track: IAutoMovieModelShapeTrack = {
      ...loop,
      section: [
        { x: -0.05, y: 0 },
        { x: 0.05, y: 0 },
        { x: 0, y: 0.1 },
      ],
    };
    const at: IAutoMovieVector3[] = vertices(mesh(track));
    track.path.points.forEach((point, i): void => {
      const [a, b] = [at[3 * 32 * i]!, at[3 * 32 * i + 1]!];
      assert.ok(
        vclose(
          { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 },
          point,
          1e-9,
        ),
      );
    });
  });

  it("tells a car's place by metres along the path", () => {
    const { station } = formModelTrack({
      ...straight,
      path: { ...straight.path, tilt: [90, 90, 90] },
    });
    const { position, rotation } = station({ distance: 5.5 });
    assert.ok(vclose(position, { x: 0, y: 1, z: 5.5 }, 1e-12));
    const axis = (x: number, y: number, z: number): IAutoMovieVector3 =>
      rotateVector(rotation, { x, y, z });
    assert.ok(vclose(axis(1, 0, 0), { x: 0, y: 0, z: 1 }, 1e-12));
    // Banked by a quarter turn about +Z, the section's +X stands up.
    assert.ok(vclose(axis(0, 1, 0), { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(vclose(axis(0, 0, 1), { x: -1, y: 0, z: 0 }, 1e-12));
  });

  it("refuses a place off the path, a section that crosses itself and a bad path", () => {
    const { station } = formModelTrack(straight);
    assert.throws(() => station({ distance: 10.5 }), /lies off the path/);
    assert.throws(() => station({ distance: -1 }), /lies off the path/);
    assert.throws(() => station({ at: 0.5 }));
    assert.throws(() =>
      mesh({
        ...straight,
        section: [section[0]!, section[2]!, section[1]!, section[3]!],
      }),
    );
    assert.throws(
      () => mesh({ ...straight, path: { points: [{ x: 0, y: 0, z: 0 }] } }),
      /path is refused/,
    );
    assert.throws(() => mesh({ ...straight, segments: 0 }), /whole number/);
  });
});
