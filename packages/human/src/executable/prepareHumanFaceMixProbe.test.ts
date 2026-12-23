import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanFaceMixReading } from "./IHumanFaceMixReading";
import { prepareHumanFaceMixProbe } from "./prepareHumanFaceMixProbe";

/** Openings of 40 mm by 4 mm, each a rim of eight vertices about a hub. */
const RIM: readonly (readonly [height: number, across: number])[] = [
  [0, -0.02], [0.002, -0.01], [0.002, 0], [0.002, 0.01],
  [0, 0.02], [-0.002, 0.01], [-0.002, 0], [-0.002, -0.01],
];
const UPPER: readonly number[] = [1, 2, 3];
const OWNERS: string[] = ["head", "mouth.sac", "eye.pocket", "eye.pocket.mirror"];

function face(): { skin: IAutoMovieHumanPreparedSkin; positions: number[]; cheek: number } {
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  // The mouth's hub lines it. The eyes' rims line the pockets and the hub is skin.
  for (const [across, rim, hub] of [[0, 0, 1], [0.05, 2, 0], [-0.05, 3, 0]] as const) {
    const first: number = positions.length / 3;
    for (const [height, z] of RIM) {
      positions.push(0, height, z + across);
      coordinates.push(rim, 0, 0);
    }
    positions.push(-0.01, 0, across);
    coordinates.push(hub, 0, 0);
    for (let k: number = 0; k < 8; ++k) indices.push(first + 8, first + k, first + ((k + 1) % 8));
  }
  const cheek: number = positions.length / 3;
  positions.push(0, 0.05, 0, 0, 0.05, 0.002, 0, 0.052, 0);
  coordinates.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
  indices.push(cheek, cheek + 1, cheek + 2);
  const moved: number[] = Array.from({ length: positions.length / 3 }, (_, v: number): number => v);
  const skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners"> = {
    bodyMesh: {
      positions, indices, normals: null, uvs: null, skin: null,
      targets: [{ name: "all", indices: moved, positions: positions.map((): number => 0), normals: null }],
    },
    coordinates: Float64Array.from(coordinates), owners: OWNERS,
  };
  return { skin: skin as IAutoMovieHumanPreparedSkin, positions, cheek };
}

function assertEdges(edges: IHumanFaceMixReading.IEdges, open: number, crossed: number): void {
  assert.ok(Math.abs(edges.open - open) < 1e-9, `open ${edges.open}`);
  assert.ok(Math.abs(edges.crossed - crossed) < 1e-9, `crossed ${edges.crossed}`);
}

describe("prepareHumanFaceMixProbe", (): void => {
  test("reads the rest openings of the lips and both lids", (): void => {
    const { skin, positions } = face();
    const reading: IHumanFaceMixReading = prepareHumanFaceMixProbe(skin)(positions, []);
    assertEdges(reading.lips, 4, 0);
    assertEdges(reading.lids.left, 4, 0);
    assertEdges(reading.lids.right, 4, 0);
    assert.deepEqual(reading.turned, { triangles: [], area: 0 });
  });

  test("reads an upper edge pulled past the lower one as crossed, each opening alone", (): void => {
    const { skin, positions } = face();
    const posed: number[] = [...positions];
    for (const v of UPPER) posed[3 * v + 1]! -= 0.005;
    // The eye at -Z is the person's left. Its lid stops 1 mm short.
    for (const v of UPPER) posed[3 * (18 + v) + 1]! -= 0.003;
    const reading: IHumanFaceMixReading = prepareHumanFaceMixProbe(skin)(posed, []);
    assertEdges(reading.lips, 0, 1);
    assertEdges(reading.lids.left, 1, 0);
    assertEdges(reading.lids.right, 4, 0);
  });

  test("reads the upper edge where it lies in the pose, not where it rested", (): void => {
    const { skin, positions } = face();
    const posed: number[] = [...positions];
    // The upper lip slides sideways over a lower lip that slopes.
    for (const v of [5, 6, 7]) posed[3 * v + 1] = -0.002 + 0.1 * posed[3 * v + 2]!;
    for (const v of UPPER) posed[3 * v + 2]! += 0.004;
    const reading: IHumanFaceMixReading = prepareHumanFaceMixProbe(skin)(posed, []);
    // At z = -6 mm the lower lip stands 0.6 mm lower than in its middle.
    assertEdges(reading.lips, 4.6, 0);
  });

  test("counts a turned triangle only when no expression turns it alone", (): void => {
    const { skin, positions, cheek } = face();
    const posed: number[] = [...positions];
    posed[3 * (cheek + 2) + 1] = 0.048;
    const probe: ReturnType<typeof prepareHumanFaceMixProbe> = prepareHumanFaceMixProbe(skin);
    const { triangles, area } = probe(posed, [positions]).turned;
    assert.deepEqual(triangles, [24]);
    assert.ok(Math.abs(area - 2) < 1e-9);
    assert.deepEqual(probe(posed, [positions, posed]).turned, { triangles: [], area: 0 });
  });
});
