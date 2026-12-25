import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieProceduralSurface } from "@automovie/interface";

import type { IValidateMaterialProceduralProps } from "./IValidateMaterialProceduralProps";

import { validatePiece } from "./validatePiece";

function check(tile: { u: number; v: number }, parts: object[]): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const collector = {
    push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]),
    positive: (path: string, value: number): void => {
      if (!(value > 0)) items.push([path, value]);
    },
  };
  validatePiece({ tile } as unknown as IAutoMovieProceduralSurface.IPiece, "$m", {
    collector,
    parts,
    partsPath: "$parts",
    material: { id: "quilt" },
  } as unknown as IValidateMaterialProceduralProps);
  return items;
}

const mesh = (material: string, uvs: number[] | null): object => ({ material, geometry: { type: "mesh", mesh: { uvs } } });

describe("validatePiece", (): void => {
  test("a positive tile on meshes with UV0 is valid", (): void => {
    assert.deepEqual(check({ u: 1, v: 2 }, [mesh("quilt", [0, 0]), mesh("other", null)]), []);
  });

  test("reports each non-positive tile axis", (): void => {
    assert.deepEqual(check({ u: 0, v: -1 }, []), [
      ["$m.piece.tile.u", 0],
      ["$m.piece.tile.v", -1],
    ]);
  });

  test("a part citing the material needs a mesh with UV0", (): void => {
    assert.deepEqual(check({ u: 1, v: 1 }, [mesh("quilt", null), { material: "quilt", geometry: { type: "box" } }]), [
      ["$parts[0].geometry.mesh.uvs", null],
      ["$parts[1].geometry", "box"],
    ]);
  });
});
