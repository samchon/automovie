import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanLipSheets } from "../test/skin-rig/createHumanLipSheets";
import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";

type Sheets = ReturnType<typeof createHumanLipSheets>;

const REACH: number = 0.015;

function sealOf(sheets: Sheets, bound: Uint8Array = new Uint8Array(sheets.coincident.length)): IHumanLipSeal {
  const seal: IHumanLipSeal | null = prepareHumanLipSeal({ ...sheets, bound, reach: REACH });
  assert.ok(seal);
  return seal;
}

/** The skin after one of the seal's motions, and each vertex's shift up. */
function moved(seal: IHumanLipSeal, posed: readonly number[], motion: "part" | "close"): {
  skin: number[];
  up: (v: number) => number;
} {
  const out: Float64Array = new Float64Array(3 * seal.vertices.length);
  seal[motion](posed, out);
  const skin: number[] = [...posed];
  seal.vertices.forEach((v: number, i: number): void => {
    for (let axis: number = 0; axis < 3; ++axis) skin[3 * v + axis]! += out[3 * i + axis]!;
  });
  return { skin, up: (v: number): number => skin[3 * v + 1]! - posed[3 * v + 1]! };
}

/** The same sheets with the lower lip raised between the middle and one corner. */
function raised({ positions, at }: Sheets, height: number): number[] {
  const first: number = 3 * at(-1, 0, 0);
  return positions.map((value: number, i: number): number =>
    i >= first && i % 3 === 1 ? value + height * Math.max(0, Math.sin(Math.PI * positions[i + 1]! / 0.025)) : value);
}

describe("prepareHumanLipSeal", (): void => {
  test("lays the edges on each other from corner to corner", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const { skin, up } = moved(sealOf(sheets), sheets.positions, "close");
    for (let column: number = 0; column < sheets.columns; ++column) {
      const [upper, lower]: [number, number] = [sheets.at(1, 0, column), sheets.at(-1, 0, column)];
      assert.ok(Math.abs(skin[3 * upper + 1]! - skin[3 * lower + 1]!) < 1e-12, `column ${column}`);
    }
    // The lower lip makes the longer way.
    assert.ok(Math.abs(-up(sheets.at(1, 0, 10)) - 0.002 * HUMAN_LIP_CLOSURE.upper) < 1e-12);
  });

  test("parts crossed lips to contact and leaves places apart as they are", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const seal: IHumanLipSeal = sealOf(sheets);
    const posed: number[] = raised(sheets, 0.003);
    assert.equal(seal.crossing(sheets.positions), 0);
    // Half way to the corner the opening at rest is 1.5 mm. Nearer to it the lips cross more.
    assert.ok(seal.crossing(posed) > 0.0015);
    const { skin, up } = moved(seal, posed, "part");
    assert.ok(seal.crossing(skin) < 1e-12);
    assert.ok(up(sheets.at(1, 0, 15)) > 0 && up(sheets.at(-1, 0, 15)) < 0);
    // The other half stays open.
    for (const side of [1, -1] as const)
      for (const column of [3, 6, 10]) assert.equal(up(sheets.at(side, 0, column)), 0);
  });

  test("fades with the distance and holds the lining that is bound", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const { up } = moved(sealOf(sheets), sheets.positions, "close");
    let last: number = Infinity;
    for (let row: number = 0; row < sheets.rows; ++row) {
      const shift: number = up(sheets.at(-1, row, 10));
      assert.ok(shift <= last && shift >= 0, `row ${row}`);
      last = shift;
    }
    assert.equal(last, 0);
    const bound: Uint8Array = new Uint8Array(sheets.coincident.length);
    for (let column: number = 0; column < sheets.columns; ++column) bound[sheets.at(-1, 3, column)] = 1;
    const held: ReturnType<typeof moved> = moved(sealOf(sheets, bound), sheets.positions, "close");
    assert.equal(held.up(sheets.at(-1, 3, 10)), 0);
    assert.ok(held.up(sheets.at(-1, 1, 10)) > 0);
  });

  test("keeps an edge's small waves out of the skin away from it", (): void => {
    // The lower edge waves by 0.4 mm from column to column.
    const sheets: Sheets = createHumanLipSheets((z: number, side: 1 | -1): number =>
      0.002 + (side < 0 && Math.round(z / 0.0025) % 2 === 0 ? 0.0004 : 0));
    const { up } = moved(sealOf(sheets), sheets.positions, "close");
    /** Mean step between neighbouring columns of the lower lip over the row's own shift. */
    const roughness = (row: number): number => {
      let sum: number = 0;
      for (let column: number = 6; column < 14; ++column)
        sum += Math.abs(up(sheets.at(-1, row, column)) - up(sheets.at(-1, row, column + 1)));
      return sum / 8 / up(sheets.at(-1, row, 10));
    };
    assert.ok(roughness(0) > 0.05);
    assert.ok(roughness(4) < roughness(0) / 5, `${roughness(4)} of ${roughness(0)}`);
  });

  test("is absent from a skin without two edges", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    assert.equal(
      prepareHumanLipSeal({
        ...sheets,
        rimSides: sheets.rimSides.map((side: number): number => Math.max(0, side)),
        bound: new Uint8Array(sheets.coincident.length),
        reach: REACH,
      }),
      null,
    );
  });
});
