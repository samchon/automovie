import { nclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { formModelSheet } from "./formModelSheet";

function sheet(outline: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieMesh {
  const form = formModelSheet({ type: "sheet", outline });
  assert.equal(form.solids.length, 0);
  return (form.drawn as { mesh: IAutoMovieMesh }).mesh;
}

/** The triangles' areas, positive where they face +Z. */
function areas({ positions, indices }: IAutoMovieMesh): number[] {
  const out: number[] = [];
  for (let i: number = 0; i < indices!.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => 3 * indices![i + k]!);
    out.push(
      ((positions[b!]! - positions[a!]!) * (positions[c! + 1]! - positions[a! + 1]!) -
        (positions[b! + 1]! - positions[a! + 1]!) *
          (positions[c!]! - positions[a!]!)) /
        2,
    );
  }
  return out;
}

describe("formModelSheet", () => {
  it("covers its outline once, facing +Z whichever way the outline runs", () => {
    const pool = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 3 },
      { x: 0, y: 3 },
    ];
    for (const outline of [pool, [...pool].reverse()]) {
      const faces: number[] = areas(sheet(outline));
      assert.ok(faces.every((area): boolean => area > 0));
      assert.ok(nclose(faces.reduce((sum, area) => sum + area, 0), 12, 1e-12));
    }
  });

  it("refuses an outline that crosses itself", () => {
    assert.throws(() =>
      sheet([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ]),
    );
  });
});
