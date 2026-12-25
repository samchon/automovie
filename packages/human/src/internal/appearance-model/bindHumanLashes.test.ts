import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMesh, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLashRoot } from "../eyelashes/IHumanLashRoot";
import type { IHumanLashRow } from "../eyelashes/IHumanLashRow";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../eyelashes/IHumanLashShafts";
import { sampleHumanLashShafts } from "../eyelashes/sampleHumanLashShafts";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanLashes } from "./bindHumanLashes";

/**
 * A straight upper margin a metre up, as tall as a person's eye: four ciliary
 * vertices along Z, four posterior ones 2 mm behind them, and one far vertex
 * no lash reads.
 */
const POSITIONS: readonly number[] = [
  ...[0, 1, 2, 3].flatMap((i: number): number[] => [0.1, 1, 0.004 * i]),
  ...[0, 1, 2, 3].flatMap((i: number): number[] => [0.098, 1, 0.004 * i]),
  0, 0, 0,
];

const COUNT: number = POSITIONS.length / 3;

/** Single precision holds a coordinate a metre from the origin to this, metres. */
const SINGLE: number = 4 * 2 ** -24;

const JOINTS: NonNullable<IAutoMovieMesh["skin"]>["joints"] =
  ["head", "jaw", "neck", "leftEye", "rightEye", "spine", "chest", "hips"];

function body(
  influences: readonly (readonly [joint: number, weight: number])[][],
  targets?: IAutoMovieMeshMorphTarget[],
): IAutoMovieMesh {
  const rows: (readonly [number, number])[] = influences.flatMap((row) =>
    [0, 1, 2, 3].map((slot: number): readonly [number, number] => row[slot] ?? [0, 0]));
  return {
    positions: [...POSITIONS], normals: null, uvs: null, indices: null,
    skin: {
      joints: JOINTS, method: "dual-quaternion",
      boneIndices: rows.map(([joint]) => joint), weights: rows.map(([, weight]) => weight),
    },
    ...(targets === undefined ? {} : { targets }),
  };
}

function rigid(): (readonly [number, number])[][] {
  return Array.from({ length: COUNT }, (): (readonly [number, number])[] => [[0, 1]]);
}

/** Two lashes on the middle edge, a quarter and three quarters along it. */
function lashes(): IHumanLashSet {
  const roots: IHumanLashRoot[] = [0.25, 0.75].map((weight: number, order: number): IHumanLashRoot => ({
    side: "left", row: "upper", order, corners: [1, 2, 5], weights: [1 - weight, weight, 0],
    seat: [0.1, 1, 0.004 * (1 + weight)], fan: 0,
    // The shaft bends upwards as it runs ahead.
    path: Float64Array.of(0, 0, 0, 0.004, 0.001, 0, 0.007, 0.005, 0.001),
    length: 0.01, radius: 0.00005,
  }));
  const row: IHumanLashRow = { side: "left", row: "upper", eye: [0.088, 1, 0], span: 0.01, roots };
  const empty: IHumanLashRow = { ...row, row: "lower", roots: [] };
  return {
    side: "left", color: "black", length: 10, rows: [row, empty], count: 2, segments: 2,
    vertices: Uint32Array.of(1, 2, 5),
    sample(positions: ArrayLike<number>): IHumanLashShafts {
      const shafts: IHumanLashShafts = { points: new Float64Array(18) };
      sampleHumanLashShafts([row, empty], positions, shafts);
      return shafts;
    },
  };
}

/** Move every body vertex, as a sparse or dense body shape. */
function shape(
  name: string, move: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple, vertices: readonly number[] | null,
): IAutoMovieMeshMorphTarget {
  const rows: readonly number[] = vertices ?? Array.from({ length: COUNT }, (_: unknown, i: number): number => i);
  return {
    name, indices: vertices === null ? null : [...vertices], normals: null,
    positions: rows.flatMap((vertex: number): AutoMovieVector3Tuple => {
      const point: AutoMovieVector3Tuple = at(POSITIONS, vertex);
      return Vector.sub(move(point), point);
    }),
  };
}

function at(field: ArrayLike<number>, index: number): AutoMovieVector3Tuple {
  return [field[3 * index]!, field[3 * index + 1]!, field[3 * index + 2]!];
}

/** Positions of the part with one shape at full weight. */
function posed(part: IHumanAttachmentPart,target: IAutoMovieMeshMorphTarget): number[] {
  const result: number[] = [...part.mesh.positions];
  const rows: ArrayLike<number> | null = target.indices ?? null;
  for (let row: number = 0; row < target.positions.length; ++row) {
    const vertex: number = rows === null ? Math.floor(row / 3) : rows[Math.floor(row / 3)]!;
    result[3 * vertex + (row % 3)]! += target.positions[row]!;
  }
  return result;
}

test("a shaft takes its root's edge-weighted joints from end to end", (): void => {
  const weights: (readonly [number, number])[][] = rigid();
  weights[1] = [[0, 0.5], [3, 0.5]];
  weights[2] = [[3, 1]];
  const { mesh, dropped }: IHumanAttachmentPart = bindHumanLashes(body(weights), lashes());
  assert.equal(dropped, 0);
  assert.equal(mesh.skin!.method, "dual-quaternion");
  assert.equal(mesh.skin!.joints, JOINTS);
  const half: number = mesh.positions.length / 6;
  for (let vertex: number = 0; vertex < 2 * half; ++vertex) {
    // The root at w reads (1 - w) of vertex 1 and w of vertex 2.
    const head: number = 0.5 * (vertex < half ? 0.75 : 0.25);
    const row: Map<number, number> = new Map([0, 1, 2, 3].flatMap((slot: number): [number, number][] =>
      mesh.skin!.weights[4 * vertex + slot]! === 0 ? [] :
        [[mesh.skin!.boneIndices[4 * vertex + slot]!, mesh.skin!.weights[4 * vertex + slot]!]]));
    assert.deepEqual([...row.keys()], [3, 0]);
    assert.equal(row.get(0), Math.fround(head));
    assert.equal(row.get(3), Math.fround(1 - head));
  }
});

test("weight beyond the body's influence limit is measured and shared out", (): void => {
  const weights: (readonly [number, number])[][] = rigid();
  weights[1] = [[0, 0.4], [1, 0.3], [2, 0.2], [3, 0.1]];
  weights[2] = [[4, 0.4], [5, 0.3], [6, 0.2], [7, 0.1]];
  const { mesh, dropped }: IHumanAttachmentPart = bindHumanLashes(body(weights), lashes());
  // Three quarters of one row outweigh the other's greatest share, 0.1 = 0.25 x 0.4,
  // in all but its least: 0.3, 0.225, 0.15 and 0.1 remain.
  assert.ok(Math.abs(dropped - (1 - 0.775)) < 1e-12, `${dropped}`);
  for (let vertex: number = 0; vertex < mesh.positions.length / 3; ++vertex) {
    const row: number[] = Array.from(mesh.skin!.weights.slice(4 * vertex, 4 * vertex + 4));
    assert.ok(Math.abs(row.reduce((a: number, b: number): number => a + b) - 1) < 1e-6);
    assert.ok(Math.abs(row[0]! - 0.3 / 0.775) < 1e-7);
  }
});

// Conditions of charbaby 047e164d, tests/unit/test_lid_attachments.py
// `test_all_vertices_in_a_lash_column_move_with_its_root` and
// `test_small_omissions_identified_by_name_and_threshold` (MIT), on this body.
test("every point of a lash moves with its root, and only a still shape is left out", (): void => {
  const lid: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];
  const turn: number = -0.6;
  function roll([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    // About the globe's lateral axis, 12 mm behind the margin.
    const dx: number = x - 0.088;
    const dy: number = y - 1;
    return [
      0.088 + dx * Math.cos(turn) - dy * Math.sin(turn), 1 + dx * Math.sin(turn) + dy * Math.cos(turn), z,
    ];
  }
  const weight: NonNullable<IAutoMovieMeshMorphTarget["weight"]> =
    { factors: [{ coordinate: { of: "jaw", axis: "flexion" }, curve: { points: [{ source: 0, output: 0 }, { source: 20, output: 1 }] } }] };
  const part: IHumanAttachmentPart =bindHumanLashes(body(rigid(), [
    shape("still", (point) => point, null),
    shape("elsewhere", () => [0.5, 0, 0], [8]),
    shape("lateral", ([x, y, z]) => [x, y, z + 0.00025], null),
    { ...shape("eyeBlinkLeft", roll, lid), weight },
  ]), lashes());
  const targets: readonly IAutoMovieMeshMorphTarget[] = part.mesh.targets!;
  assert.deepEqual(targets.map(({ name }) => name), ["lateral", "eyeBlinkLeft"]);
  const [lateral, blink]: readonly IAutoMovieMeshMorphTarget[] = targets;
  const vertices: number = part.mesh.positions.length / 3;

  // Only Z moves, so X and Y keep their bits and Z the whole shift.
  const shifted: number[] = posed(part, lateral!);
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    const move: AutoMovieVector3Tuple = Vector.sub(at(shifted, vertex), at(part.mesh.positions, vertex));
    assert.ok(Vector.distance(move, [0, 0, 0.00025]) < SINGLE, `vertex ${vertex}: ${move}`);
  }

  // A rolled lid turns its lashes by a share of the way: 0.34 of the root's own turn, and
  // 0.28 of the angle it falls by. Every vertex of a lash turns alike about its root.
  const root: AutoMovieVector3Tuple = [0.1, 1, 0];
  const share: number = 0.34 * turn + 0.28 * Math.atan2(roll(root)[1] - 1, 0.012);
  function carry([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    const [ox, oy]: AutoMovieVector3Tuple = roll(root);
    return [
      ox + (x - 0.1) * Math.cos(share) - (y - 1) * Math.sin(share),
      oy + (x - 0.1) * Math.sin(share) + (y - 1) * Math.cos(share),
      z,
    ];
  }
  assert.equal(blink!.weight, weight);
  assert.equal("weight" in lateral!, false);
  const rolled: number[] = posed(part, blink!);
  for (let vertex: number = 0; vertex < vertices; ++vertex)
    assert.ok(
      Vector.distance(at(rolled, vertex), carry(at(part.mesh.positions, vertex))) < 2 * SINGLE, `vertex ${vertex}`,
    );
});

test("a body without a skin is refused", (): void => {
  assert.throws(() => bindHumanLashes({ ...body(rigid()), skin: null }, lashes()), /skinned body/u);
});
