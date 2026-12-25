import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanLipSheets } from "../test/skin-rig/createHumanLipSheets";
import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";

type Sheets = ReturnType<typeof createHumanLipSheets>;

/** How far each lip's motion runs, metres. Its first three rows are the red. */
const LIP: { red: number; reach: number } = { red: 0.005, reach: 0.015 };

function sealOf(sheets: Sheets, lining: Uint8Array = new Uint8Array(sheets.count)): IHumanLipSeal {
  const seal: IHumanLipSeal | null = prepareHumanLipSeal({ ...sheets, lining, upper: LIP, lower: LIP });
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
function raised({ positions, lower }: Sheets, height: number): number[] {
  const first: number = 3 * lower;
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

  test("moves the red whole, fades below it and holds the lining that is bound", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const { up } = moved(sealOf(sheets), sheets.positions, "close");
    let last: number = Infinity;
    for (let row: number = 0; row < sheets.rows; ++row) {
      const shift: number = up(sheets.at(-1, row, 10));
      assert.ok(shift <= last && shift >= 0, `row ${row}`);
      last = shift;
    }
    assert.equal(last, 0);
    for (const row of [1, 2]) assert.ok(up(sheets.at(-1, row, 10)) > 0.98 * up(sheets.at(-1, 0, 10)), `row ${row}`);
    // The lower sheet lines the mouth, and its fourth row lies on the bone.
    const lining: Uint8Array = new Uint8Array(sheets.count);
    lining.fill(1, sheets.lower);
    for (let column: number = 0; column < sheets.columns; ++column) lining[sheets.at(-1, 3, column)] = 2;
    const held: ReturnType<typeof moved> = moved(sealOf(sheets, lining), sheets.positions, "close");
    assert.equal(held.up(sheets.at(-1, 3, 10)), 0);
    assert.ok(held.up(sheets.at(-1, 1, 10)) > 0 && held.up(sheets.at(-1, 1, 10)) < 0.9 * held.up(sheets.at(-1, 0, 10)));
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

  test("brings a lip that is set back forward again, and less so into the corners", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const first: number = 3 * sheets.lower;
    const posed: number[] = sheets.positions.map((value: number, i: number): number =>
      i >= first && i % 3 === 0 ? value - 0.003 : value);
    const { skin } = moved(sealOf(sheets), posed, "close");
    const forward = (side: 1 | -1, column: number): number => {
      const x: number = 3 * sheets.at(side, 0, column);
      return skin[x]! - posed[x]!;
    };
    assert.ok(Math.abs(forward(-1, 10) - 0.003 * (1 - HUMAN_LIP_CLOSURE.upper)) < 1e-12, `${forward(-1, 10)}`);
    assert.ok(Math.abs(forward(1, 10) + 0.003 * HUMAN_LIP_CLOSURE.upper) < 1e-12, `${forward(1, 10)}`);
    for (const corner of [0, sheets.columns - 1])
      assert.ok(Math.abs(forward(-1, corner)) < forward(-1, 10) / 4, `${forward(-1, corner)} in a corner`);
  });

  test("brings lips with a resting sagittal overjet into 3D contact from corner to corner", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    // Give the upper lip a realistic 2 mm forward overjet tapering smoothly to the corners.
    const overjet: number[] = sheets.positions.map((value: number, i: number): number => {
      if (i % 3 !== 0 || i >= 3 * sheets.lower) return value;
      const z: number = sheets.positions[i + 2]!;
      const u: number = z / 0.025;
      return value + 0.002 * (1 - u * u);
    });
    const seal: IHumanLipSeal = sealOf({ ...sheets, positions: overjet });
    assert.ok(seal.separation(overjet) > 0.002);
    const { skin } = moved(seal, overjet, "close");
    assert.ok(seal.separation(skin) < 1e-12, `residual separation ${seal.separation(skin)}`);
  });

  test("is absent from a skin without two edges", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    assert.equal(
      prepareHumanLipSeal({
        ...sheets,
        rimSides: sheets.rimSides.map((side: number): number => Math.max(0, side)),
        lining: new Uint8Array(sheets.count),
        upper: LIP,
        lower: LIP,
      }),
      null,
    );
  });
});
