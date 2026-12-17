import { nclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";
import { formModelSheet } from "./formModelSheet";

function sheet(
  outline: readonly IAutoMovieModelOutlinePoint[],
  holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[],
): IAutoMovieMesh {
  const form = formModelSheet({ type: "sheet", outline, ...(holes === undefined ? {} : { holes }) });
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

  it("leaves its openings bare, as a printed ring's middle", () => {
    const square = (half: number): IAutoMovieModelOutlinePoint[] => [
      { x: -half, y: -half },
      { x: half, y: -half },
      { x: half, y: half },
      { x: -half, y: half },
    ];
    const faces: number[] = areas(sheet(square(2), [square(1).reverse()]));
    assert.ok(faces.every((area): boolean => area > 0));
    assert.ok(nclose(faces.reduce((sum, area) => sum + area, 0), 16 - 4, 1e-12));
  });

  it("paints a sheet as a decal, apart from a solid of its colour", () => {
    const result = compileModelDeclaration({
      name: "hob",
      dimensions: { family: "hob", values: {}, choices: {}, bands: {}, figures: {}, units: {} },
      parts: [
        { id: "glass", color: "#111111", shape: { type: "box", width: 0.6, height: 0.004, depth: 0.5 } },
        {
          id: "zone",
          color: "#111111",
          shape: { type: "sheet", outline: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.1 }] },
        },
      ],
      connections: [],
      physics: null,
    });
    if (!result.success) throw new Error(result.errors[0]!.reason);
    const { parts, materials } = result.value.model;
    const of = (id: string) =>
      materials.find((material) => material.id === parts.find((part) => part.id === id)!.material)!;
    assert.equal(of("zone").decal, true);
    assert.equal(of("glass").decal, undefined);
    assert.notEqual(of("zone").id, of("glass").id);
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
