import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelSkinMesh } from "./IModelSkinMesh";
import type { IModelSkinSection } from "./IModelSkinSection";
import { tubeModelSkin } from "./tubeModelSkin";

function tube(
  sections: readonly IModelSkinSection[],
  shape: IAutoMovieModelShapeSkin.ITube,
): IModelSkinMesh {
  const mesh: IModelSkinMesh = {
    positions: [],
    normals: [],
    indices: [],
    influences: [],
  };
  tubeModelSkin(mesh, shape, sections);
  return mesh;
}

function section(
  centre: IAutoMovieVector3,
  across: number = 1,
  along: number = across,
): IModelSkinSection {
  return { centre, across, along, influences: [{ part: "bar", weight: 1 }] };
}

function points({ positions }: IModelSkinMesh): IAutoMovieVector3[] {
  return Array.from({ length: positions.length / 3 }, (_, i) => ({
    x: positions[3 * i]!,
    y: positions[3 * i + 1]!,
    z: positions[3 * i + 2]!,
  }));
}

/** Volume by the divergence theorem, positive for outward triangles. */
function volume(mesh: IModelSkinMesh): number {
  const at: IAutoMovieVector3[] = points(mesh);
  let sum: number = 0;
  for (let t: number = 0; t < mesh.indices.length; t += 3)
    sum +=
      dot(
        at[mesh.indices[t]!]!,
        cross(at[mesh.indices[t + 1]!]!, at[mesh.indices[t + 2]!]!),
      ) / 6;
  return sum;
}

/** Each directed edge between places meets its opposite once. */
function closed(mesh: IModelSkinMesh): boolean {
  const at: string[] = points(mesh).map(({ x, y, z }) =>
    [x, y, z].map((value) => Math.round(value * 1e9)).join(),
  );
  const edges: Map<string, number> = new Map();
  for (let t: number = 0; t < mesh.indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const from: string = at[mesh.indices[t + k]!]!;
      const to: string = at[mesh.indices[t + ((k + 1) % 3)]!]!;
      edges.set(`${from}>${to}`, (edges.get(`${from}>${to}`) ?? 0) + 1);
      edges.set(`${to}>${from}`, (edges.get(`${to}>${from}`) ?? 0) - 1);
    }
  return [...edges.values()].every((count) => count === 0);
}

describe("tubeModelSkin", () => {
  test("encloses a straight oval prism with flat ends", () => {
    const mesh: IModelSkinMesh = tube(
      [section({ x: 0, y: 0, z: 0 }, 2, 1), section({ x: 0, y: 3, z: 0 }, 2, 1)],
      { sides: 4 },
    );
    assert.ok(closed(mesh));
    // The inscribed diamond with semi-axes 2 and 1 has an area of 4.
    assert.ok(nclose(volume(mesh), 12));
    for (const { x, z } of points(mesh))
      assert.ok(Math.abs(x) <= 2 + 1e-12 && Math.abs(z) <= 1 + 1e-12);
    // The flat ends shade flat.
    for (const [i, { x, y, z }] of points(mesh).entries())
      if (x === 0 && z === 0)
        assert.ok(nclose(mesh.normals[3 * i + 1]!, y === 0 ? -1 : 1));
  });

  test("domes each end on a half-ellipsoid of its own depth", () => {
    const mesh: IModelSkinMesh = tube(
      [section({ x: 0, y: 0, z: 0 }, 2, 1), section({ x: 0, y: 3, z: 0 }, 2, 1)],
      { sides: 8, start: 0.5, end: 0.25 },
    );
    assert.ok(closed(mesh));
    const all: IAutoMovieVector3[] = points(mesh);
    assert.ok(nclose(Math.min(...all.map(({ y }) => y)), -0.5));
    assert.ok(nclose(Math.max(...all.map(({ y }) => y)), 3.25));
    for (const { x, y, z } of all) {
      const beyond: number = y < 0 ? y / 0.5 : y > 3 ? (y - 3) / 0.25 : 0;
      assert.ok(nclose((x / 2) ** 2 + z ** 2 + beyond ** 2, 1));
    }
  });

  test("takes a dome by its share of the length through the sections", () => {
    const bent: IModelSkinSection[] = [
      section({ x: 0, y: 0, z: 0 }),
      section({ x: 0, y: 3, z: 0 }),
      section({ x: 0, y: 3, z: 5 }),
    ];
    assert.deepEqual(
      tube(bent, { sides: 8, end: { share: 0.25 } }),
      tube(bent, { sides: 8, end: 2 }),
    );
  });

  test("keeps both runs' width at a right-angled bend", () => {
    const mesh: IModelSkinMesh = tube(
      [
        section({ x: 0, y: 0, z: 0 }),
        section({ x: 0, y: 3, z: 0 }),
        section({ x: 0, y: 3, z: 3 }),
      ],
      { sides: 16 },
    );
    assert.ok(closed(mesh) && volume(mesh) > 0);
    const bend: IAutoMovieVector3[] = points(mesh).slice(16, 32);
    for (const { x, y, z } of bend) {
      assert.ok(nclose(x ** 2 + z ** 2, 1), "on the upright run");
      assert.ok(nclose(x ** 2 + (y - 3) ** 2, 1), "on the level run");
    }
  });

  test("lays a section with a normal square to it, unstretched", () => {
    const mesh: IModelSkinMesh = tube(
      [
        section({ x: 0, y: 0, z: 0 }),
        { ...section({ x: 0, y: 3, z: 0 }), normal: { x: 0, y: 0, z: 2 } },
        section({ x: 0, y: 3, z: 3 }),
      ],
      { sides: 8 },
    );
    for (const { x, y, z } of points(mesh).slice(8, 16))
      assert.ok(nclose(z, 0) && nclose(x ** 2 + (y - 3) ** 2, 1));
  });

  test("joins a second piece to the first without moving it", () => {
    const sections: IModelSkinSection[] = [
      section({ x: 0, y: 0, z: 0 }),
      section({ x: 0, y: 1, z: 0 }),
    ];
    const mesh: IModelSkinMesh = tube(sections, { sides: 4 });
    const alone: number = volume(mesh);
    tubeModelSkin(mesh, { sides: 4 }, [
      section({ x: 5, y: 0, z: 0 }),
      section({ x: 5, y: 1, z: 0 }),
    ]);
    assert.ok(closed(mesh));
    assert.ok(nclose(volume(mesh), 2 * alone));
    assert.equal(mesh.influences.length, mesh.positions.length / 3);
  });

  test("refuses what bounds no tube", () => {
    const low: IModelSkinSection = section({ x: 0, y: 0, z: 0 });
    const high: IModelSkinSection = section({ x: 0, y: 1, z: 0 });
    for (const sections of [
      [low],
      [low, low],
      [low, high, low],
      [low, section({ x: 0, y: 1, z: 0 }, 0)],
      [low, { ...high, influences: [{ part: "bar", weight: 0.5 }] }],
    ])
      assert.throws(() => tube(sections, { sides: 4 }));
    assert.throws(() => tube([low, high], { sides: 6 }));
    assert.throws(() => tube([low, high], { sides: 4, start: -1 }));
  });

  test("runs a tube along X without a turn of its section", () => {
    const mesh: IModelSkinMesh = tube(
      [section({ x: 0, y: 0, z: 0 }, 2, 1), section({ x: 1, y: 0, z: 0 }, 2, 1)],
      { sides: 4 },
    );
    assert.ok(nclose(volume(mesh), 4));
    const reach: number = Math.max(
      ...points(mesh).map((point) => Math.abs(subtract(point, { x: 0, y: 0, z: 0 }).z)),
    );
    assert.ok(nclose(reach, 2));
  });
});
