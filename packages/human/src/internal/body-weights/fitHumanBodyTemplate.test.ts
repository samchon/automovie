import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanBodyTemplateFit } from "./IHumanBodyTemplateFit";
import type { IHumanBodyTemplateFitTarget } from "./IHumanBodyTemplateFitTarget";
import { fitHumanBodyTemplate } from "./fitHumanBodyTemplate";
import { humanBodyTemplateNormals } from "./humanBodyTemplateNormals";

const EDGE: number = 0.01;
const CELLS: number = 12;

/** A sheet over the plane, facing up, as a height field. */
function sheet(
  cells: number,
  edge: number,
  start: number,
  height: (x: number, y: number) => number,
): { positions: Float64Array; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i <= cells; ++i)
    for (let j: number = 0; j <= cells; ++j) {
      const [x, y]: [number, number] = [start + i * edge, start + j * edge];
      positions.push(x, y, height(x, y));
      if (i === cells || j === cells) continue;
      const a: number = i * (cells + 1) + j;
      const b: number = a + cells + 1;
      indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

function surface(
  mesh: { positions: Float64Array; indices: number[] },
  hidden?: Uint8Array,
): IHumanBodyTemplateFitTarget {
  return {
    ...mesh,
    normals: humanBodyTemplateNormals(mesh.positions, mesh.indices),
    hidden,
  };
}

const FLAT: ReturnType<typeof sheet> = sheet(CELLS, EDGE, 0, (): number => 0);
const LIFT: number = 0.004;
/** A finer sheet that reaches past the template on every side. */
const above = (
  height: (x: number, y: number) => number,
): ReturnType<typeof sheet> => sheet(40, 0.004, -0.02, height);

describe("fitHumanBodyTemplate", (): void => {
  test("a template takes a parallel surface's place exactly", (): void => {
    const fit: IHumanBodyTemplateFit | null = fitHumanBodyTemplate(
      surface(FLAT),
      surface(above((): number => LIFT)),
      0.02,
    );
    assert.ok(fit !== null);
    fit.positions.forEach((value: number, at: number): void => {
      const expected: number = FLAT.positions[at]! + (at % 3 === 2 ? LIFT : 0);
      assert.ok(Math.abs(value - expected) < 1e-9, `${at}: ${value}`);
    });
    // The query reads the laid surface.
    const distance: number = fit.surface.queryWithin(0.053, 0.047, LIFT, 1);
    assert.ok(distance < 1e-9);
  });

  test("a template follows a waved surface to its own mesh's chord", (): void => {
    const [amplitude, wave]: [number, number] = [0.003, (2 * Math.PI) / 0.06];
    const height = (x: number): number => amplitude * Math.sin(wave * x);
    const fit: IHumanBodyTemplateFit | null = fitHumanBodyTemplate(
      surface(FLAT),
      surface(above(height)),
      0.02,
    );
    assert.ok(fit !== null);
    // A chord of one edge leaves a curve of curvature Ak² by e²Ak² / 8.
    const chord: number = (EDGE * EDGE * amplitude * wave * wave) / 8;
    for (let i: number = 2; i <= CELLS - 2; ++i)
      for (let j: number = 2; j <= CELLS - 2; ++j) {
        const o: number = 3 * (i * (CELLS + 1) + j);
        const gap: number = Math.abs(
          fit.positions[o + 2]! - height(fit.positions[o]!),
        );
        assert.ok(gap < chord, `${i}, ${j}: ${gap} m, chord ${chord} m`);
      }
  });

  test("a hidden vertex takes no match and follows its neighbours", (): void => {
    // The template has a pit three edges deep where the surface is closed.
    const middle: number = (CELLS / 2) * (CELLS + 2);
    const depth: number = 3 * EDGE;
    const pit: ReturnType<typeof sheet> = {
      ...FLAT,
      positions: FLAT.positions.slice(),
    };
    pit.positions[3 * middle + 2] = -depth;
    const target: ReturnType<typeof sheet> = above((): number => LIFT);
    const hidden: Uint8Array = new Uint8Array(FLAT.positions.length / 3);
    hidden[middle] = 1;
    const [free, blind]: (IHumanBodyTemplateFit | null)[] = [
      undefined,
      hidden,
    ].map((mask: Uint8Array | undefined): IHumanBodyTemplateFit | null =>
      fitHumanBodyTemplate(surface(pit, mask), surface(target), 2 * depth),
    );
    assert.ok(free !== null && blind !== null);
    const [closed, open]: number[] = [free, blind].map(
      (fit: IHumanBodyTemplateFit | null): number =>
        LIFT - fit!.positions[3 * middle + 2]!,
    );
    // Seen, the pit closes onto the surface. Hidden, it keeps its depth.
    assert.ok(closed! < depth / 2, `closed to ${closed} m`);
    assert.ok(open! > depth / 2, `open by ${open} m`);
  });

  test("no match within the limit or on a facing side gives no fit", (): void => {
    const far: ReturnType<typeof sheet> = above((): number => 0.05);
    assert.equal(fitHumanBodyTemplate(surface(FLAT), surface(far), 0.02), null);
    const back: ReturnType<typeof sheet> = above((): number => LIFT);
    for (let t: number = 0; t < back.indices.length; t += 3)
      [back.indices[t], back.indices[t + 1]] = [
        back.indices[t + 1]!,
        back.indices[t]!,
      ];
    assert.equal(fitHumanBodyTemplate(surface(FLAT), surface(back), 0.02), null);
    assert.equal(
      fitHumanBodyTemplate(
        surface(FLAT),
        { positions: [], normals: [], indices: [] },
        0.02,
      ),
      null,
    );
  });
});
