import assert from "node:assert/strict";

import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanToothPlacement, IAutoMovieHumanTusk } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanMouth } from "../../profile-loft/face/IHumanMouth";
import { sealHumanLips } from "../../profile-loft/face/sealHumanLips";
import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { checkHumanTuskSpace } from "./checkHumanTuskSpace";
import { prepareHumanTuskOpening } from "./prepareHumanTuskOpening";
import { sketchHumanTusk } from "./sketchHumanTusk";

/** Millimetres. A straight, closed contact above and below the same horizontal line. */
const mouth: IHumanMouth = {
  half: 25, breadth: 7, lap: 2.85, under: 2.1,
  middle: () => 1500,
  contact: () => [1500, 140],
  border: (_, lip) => [lip === "upper" ? 1508 : 1492, 146],
  beside: () => 0,
  slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
};

test("a crown parts coincident material rows and their children without moving a shared corner", () => {
  const positions = Float64Array.of(
    0.14, 1.5, -0.002, 0.14, 1.5, 0, 0.14, 1.5, 0.002,
    0.14, 1.5, 0, 0.14, 1.5, -0.001,
  );
  const net = {
    rims: { lip: [Int32Array.of(0, 1, 2), Int32Array.of(0, 3, 2)] as const },
    splits: [Int32Array.of(1, 4, 0)],
  };
  const tusk: IAutoMovieHumanTusk = {
    root: "lower.left.canine", exposedLength: 18, curvature: 0, splay: 0, taper: 1, opening: "part",
  };
  const opened = prepareHumanTuskOpening(mouth, {
    positions, parts: ["lips"], owners: new Int32Array(5), net,
  }, {
    mesh: {
      positions: [0.14, 1.502, -0.003, 0.14, 1.499, 0.003, 0.141, 1.5, 0],
      indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    },
    owners: [["lips"]],
  }, [{ tusk, hits: [{ triangle: 0, other: 0, coplanar: false }] }]);
  assert.ok(opened.has(tusk));
  assert.equal(positions[1], 1.5);
  assert.equal(positions[7], 1.5);
  assert.ok(positions[4]! > 1.5 && positions[10]! < 1.5);
  assert.equal(positions[13], positions[4]);
});

function fixture() {
  const points: number[] = [];
  const ids: number[] = [];
  const offsets = [-8, -6, -4, -3, -2, -1.5, -0.9, 0.9, 1.5, 2, 3, 4, 6, 8];
  const n = offsets.length;
  for (let z = -25; z <= 25; ++z)
    for (const [j, off] of offsets.entries()) {
      const i = points.length / 3;
      points.push(0.14, (1500 + off) / 1000, z / 1000);
      if (z > -25 && j > 0 && off !== mouth.slit.cut)
        ids.push(i - n - 1, i - 1, i, i, i - n, i - n - 1);
    }
  const positions = Float64Array.from(points);
  sealHumanLips(mouth, positions);
  return {
    mouth, positions, indices: Uint32Array.from(ids), parts: ["lips"], notes: [],
    normals: new Float64Array(points.length), owners: new Int32Array(points.length / 3),
    charts: new Float64Array(2 * points.length / 3),
  };
}

test("tusk opening follows the local crossing even when there is no intermediate ring", () => {
  const source = fixture();
  for (const opening of ["seal", "part"] as const) {
    const surface = fixture();
    const tusk: IAutoMovieHumanTusk = {
      root: "lower.left.canine", exposedLength: 18, curvature: 0, splay: 0, taper: 1, opening,
    };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const tooth: IAutoMovieHumanToothPlacement = {
      ...HUMAN_TEST_FACES.small.mouth.teeth.find(({ name }) => name === tusk.root)!,
      neck: [130, 1500, -6], axis: [1, 0, 0], along: [0, -1, 0], out: [0, 0, 1],
    };
    const mesh = sketchHumanTusk(tooth, tusk, humanMouthAccuracy(1e-4), notes)!;
    const crowns = {
      name: "mouth.teeth.lower", joint: "jaw",
      positions: Array.from(mesh.positions, (v) => v / 1000), indices: Array.from(mesh.indices),
    };
    const selected = [{ tusk, crowns, start: 0, end: crowns.indices.length }];
    checkHumanTuskSpace(selected, [crowns], surface, notes);
    if (opening === "seal") {
      assert.deepEqual(surface, source);
      assert.deepEqual(notes.map(({ contract }) => contract), ["a closed lip seal"]);
      continue;
    }
    assert.deepEqual(notes, []);
    // A separate patch in front of the opening lies at the same height
    // and lateral position. It belongs to the head, not the lip wall.
    const extra = fixture();
    const start = extra.positions.length / 3;
    const patch = [0.16, 1.501, -0.006, 0.16, 1.499, -0.006, 0.16, 1.501, -0.005];
    const separate = {
      ...extra, parts: ["lips", "head"],
      positions: Float64Array.from([...extra.positions, ...patch]),
      owners: Int32Array.from([...extra.owners, 1, 1, 1]),
      indices: Uint32Array.from([...extra.indices, start, start + 1, start + 2]),
      normals: new Float64Array(extra.positions.length + 9),
      charts: new Float64Array(extra.charts.length + 6),
    };
    checkHumanTuskSpace(selected, [crowns], separate, notes);
    assert.deepEqual(notes, []);
    assert.deepEqual(separate.positions.subarray(0, extra.positions.length), surface.positions);
    assert.deepEqual(Array.from(separate.positions.subarray(extra.positions.length)), patch);
    const blanks = { normals: null, uvs: null, skin: null };
    const crown = AutoMovieGeometryMeshCrossingQuery.prepare({ ...blanks, ...crowns });
    const intersects = (sheet: typeof surface): boolean => crown.crosses({
      ...blanks, positions: Array.from(sheet.positions), indices: Array.from(sheet.indices),
    });
    assert.ok(intersects(source));
    assert.ok(!intersects(surface));
    const restricted = { ...fixture(), mouth: { ...mouth, breadth: mouth.slit.cut } };
    const blocked: IAutoMovieConstructionDiagnostic[] = [];
    checkHumanTuskSpace(selected, [crowns], restricted, blocked);
    assert.ok(intersects(restricted));
    assert.deepEqual(restricted.positions, source.positions);
    assert.deepEqual(blocked.map(({ contract }) => contract), ["room between the lips for the crown"]);
    let changed = 0;
    for (let i = 0; i < surface.positions.length; i += 3) {
      const z = source.positions[i + 2]!;
      assert.equal(surface.positions[i], source.positions[i]);
      assert.equal(surface.positions[i + 2], z);
      const y = surface.positions[i + 1]!;
      if (z >= 0) assert.equal(y, source.positions[i + 1]);
      if (i && z === source.positions[i - 1]) assert.ok(y > surface.positions[i - 2]!);
      if (y !== source.positions[i + 1]) ++changed;
    }
    assert.ok(changed > 0);
  }
});
