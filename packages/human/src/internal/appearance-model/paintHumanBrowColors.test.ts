import type { IAutoMovieColor, IAutoMovieMaterial, IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBrowPaint } from "../brow-appearance/IHumanBrowPaint";
import { humanHairTint } from "../hair-material/humanHairTint";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { paintHumanAppearanceBody } from "./paintHumanAppearanceBody";
import { paintHumanBrowColors } from "./paintHumanBrowColors";

/** Single precision rounds a factor by at most this share. */
const SINGLE: number = 2 ** -24;

function mesh(): IAutoMovieMesh {
  return { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], normals: null, uvs: null, indices: null, skin: null };
}

function brow(
  side: IHumanBrowPaint["side"], color: IHumanBrowPaint["color"], vertices: number[], coverage: number[],
): IHumanBrowPaint {
  return { bodyMesh: mesh(), side, color, vertices: Uint32Array.from(vertices), coverage: Float32Array.from(coverage) };
}

test("drawn skin mixes toward each brow's own tint and never asks for a factor above one", (): void => {
  const base: readonly [number, number, number] = [0.2, 0.1, 0.05];
  const factors: readonly number[] = [1, 1, 1, 0.5, 0.75, 1, 1, 1, 1, 0.25, 0.5, 0.75];
  for (const [left, right] of [["white", "black"], ["black", "black"]] as const) {
    const painted: ReturnType<typeof paintHumanBrowColors> = paintHumanBrowColors(
      base, factors, null, [brow("left", left, [1], [0.75]), brow("right", right, [3], [1])],
    );
    const tints: Map<number, [number, IAutoMovieColor]> =
      new Map([[1, [0.75, humanHairTint(left)]], [3, [1, humanHairTint(right)]]]);
    for (let vertex: number = 0; vertex < 4; ++vertex) {
      const [share, tint]: [number, IAutoMovieColor | undefined] = tints.get(vertex) ?? [0, undefined];
      for (const [k, channel] of (["r", "g", "b"] as const).entries()) {
        const factor: number = painted.factors[3 * vertex + k]!;
        assert.ok(factor <= 1, `${left} vertex ${vertex} ${channel} factor ${factor}`);
        const wanted: number = (1 - share) * base[k]! * factors[3 * vertex + k]! + share * (tint?.[channel] ?? 0);
        const drawn: number = painted.base[k]! * factor;
        assert.ok(Math.abs(drawn - wanted) <= 4 * SINGLE, `${left} vertex ${vertex} ${channel}: ${drawn} for ${wanted}`);
      }
    }
    // A brow darker than the skin needs no brighter base.
    assert.equal(painted.base.every((value: number, k: number): boolean => value === base[k]), left === "black");
  }
  assert.throws(() => paintHumanBrowColors([0.2, 0, 0.1], factors, null, []), /positive skin base/u);
});

test("every drawn copy of a prepared vertex takes its brow, and the source stays compact", (): void => {
  const material: IAutoMovieMaterial = {
    id: "skin", name: null, baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
    metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: null,
  };
  const body: IAutoMovieMesh = mesh();
  attachPreparedMeshBuffers(body, {
    positions: Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]), indices: Uint16Array.from([0, 1, 2]),
  });
  // The last drawn vertex is a seam copy of prepared vertex 1.
  const { mesh: painted, material: surface }: ReturnType<typeof paintHumanAppearanceBody> =
    paintHumanAppearanceBody(body, material, Int32Array.from([0, 1, 2, 1]), [brow("left", "brown", [1], [0.5])]);
  assert.equal(surface.id, "skin");
  const source: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(body);
  assert.equal(readPreparedMeshBuffers(painted)!.positions, source!.positions);
  const colors: number[] = painted.colors!;
  assert.deepEqual(colors.slice(9, 12), colors.slice(3, 6));
  assert.notDeepEqual(colors.slice(3, 6), colors.slice(0, 3));
  // Reading the copy must not retire the source's typed buffer.
  assert.deepEqual(painted.positions.slice(3, 6), [1, 0, 0]);
  assert.ok(source!.positions instanceof Float32Array);
  assert.equal(readPreparedMeshBuffers(painted)!.positions, undefined);
  assert.equal(body.colors, undefined);
  assert.throws(() => paintHumanAppearanceBody(body, material, Int32Array.from([0]), []), /vertex map/u);
});
