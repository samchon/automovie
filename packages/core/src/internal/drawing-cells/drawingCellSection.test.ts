import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieDrawingCellSection, IAutoMovieDrawingFrame, IAutoMovieDrawingPoint, IAutoMovieHalfSpacePlane } from "@automovie/interface";


import { drawingCellSection } from "./drawingCellSection";

const plane = (x: number, y: number, z: number, offset: number): IAutoMovieHalfSpacePlane => ({ normal: { x, y, z }, offset });
const frame = (z: number): IAutoMovieDrawingFrame =>
  ({ origin: { x: 0, y: 0, z }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } }) as IAutoMovieDrawingFrame;
const BOX: IAutoMovieHalfSpacePlane[] = [
  plane(1, 0, 0, 1),
  plane(-1, 0, 0, 0),
  plane(0, 1, 0, 2),
  plane(0, -1, 0, 0),
  plane(0, 0, 1, 3),
  plane(0, 0, -1, 0),
];
const area = (polygon: readonly IAutoMovieDrawingPoint[]): number =>
  polygon.reduce((sum: number, p: IAutoMovieDrawingPoint, i: number): number => {
    const q: IAutoMovieDrawingPoint = polygon[(i + 1) % polygon.length]!;
    return sum + (p.x * q.y - q.x * p.y) / 2;
  }, 0);

void test("cuts a bounded cell's section on the page", (): void => {
  const section: IAutoMovieDrawingCellSection.IResult = drawingCellSection(frame(1), BOX);
  assert.equal(section.bounded, true);
  assert.ok(Math.abs(area(section.polygon) - 2) < 1e-9);
  assert.ok(
    section.polygon.every(
      (p: IAutoMovieDrawingPoint): boolean => p.x > -1e-9 && p.x < 1 + 1e-9 && p.y > -1e-9 && p.y < 2 + 1e-9,
    ),
  );
});

void test("keeps corners on a plane's line without adding a crossing", (): void => {
  // The diagonal x + y = 0 passes two corners of the square working bound.
  const { polygon } = drawingCellSection(frame(1), [plane(1, 1, 0, 0)]);
  assert.equal(polygon.length, 3);
  assert.ok(polygon.every((p: IAutoMovieDrawingPoint): boolean => p.x + p.y <= 0));
});

void test("drops the whole section where a page-parallel plane excludes the page", (): void => {
  assert.deepEqual(drawingCellSection(frame(5), BOX), { polygon: [], bounded: true });
});

void test("reports a section that reaches the working bound as unbounded", (): void => {
  assert.equal(drawingCellSection(frame(1), [plane(1, 0, 0, 1)]).bounded, false);
});

void test("reports an empty clip as an empty bounded section", (): void => {
  assert.deepEqual(drawingCellSection(frame(1), [plane(1, 0, 0, -1), plane(-1, 0, 0, 0)]), { polygon: [], bounded: true });
});
