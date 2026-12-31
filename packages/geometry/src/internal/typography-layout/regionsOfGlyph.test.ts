import type {
  AutoMovieVector2Tuple,
  IAutoMovieFontSegment,
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { makeRng } from "../test/engine/makeRng";
import { regionsOfGlyph } from "./regionsOfGlyph";

/** An axis-aligned box and how often it winds around its inside. */
interface IBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  turn: 1 | -1;
}

/** Straight sides through corners in the order given. */
function contourOf(corners: readonly AutoMovieVector2Tuple[]): IAutoMovieFontSegment[] {
  return corners.map((start, at): IAutoMovieFontSegment => {
    const end: AutoMovieVector2Tuple = corners[(at + 1) % corners.length]!;
    return { start, control: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], end };
  });
}

function boxContour({ x0, y0, x1, y1, turn }: IBox): IAutoMovieFontSegment[] {
  const corners: AutoMovieVector2Tuple[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return contourOf(turn === 1 ? corners : corners.reverse());
}

function regionsOf(contours: IAutoMovieFontSegment[][]): IAutoMoviePlanarRegion[] {
  const result = regionsOfGlyph({ codePoint: 0x41, advance: 0, contours }, 1, 0.25);
  assert.ok(result.success);
  return result.value;
}

/** Whether a ring of upright and level sides holds a point that lies on none of them. */
function holds(ring: readonly IAutoMovieVector2[], x: number, y: number): boolean {
  let inside: boolean = false;
  ring.forEach((a, at): void => {
    const b: IAutoMovieVector2 = ring[(at + 1) % ring.length]!;
    assert.ok(a.x === b.x || a.y === b.y);
    if (a.x === b.x && a.x > x && a.y > y !== b.y > y) inside = !inside;
  });
  return inside;
}

/** Compare every unit cell with the sum of the windings of the boxes around it. */
function assertInk(boxes: readonly IBox[], size: number): void {
  const regions: IAutoMoviePlanarRegion[] = regionsOf(boxes.map(boxContour));
  for (let x: number = 0.5; x < size; ++x)
    for (let y: number = 0.5; y < size; ++y) {
      const winding: number = boxes.reduce((sum, box) =>
        x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1 ? sum + box.turn : sum, 0);
      const covering: number = regions.filter(({ outer, holes }) =>
        holds(outer, x, y) && !(holes ?? []).some((hole) => holds(hole, x, y))).length;
      assert.equal(covering, winding === 0 ? 0 : 1, `${x}, ${y} in ${JSON.stringify(boxes)}`);
    }
}

describe("regionsOfGlyph", (): void => {
  test("boxes that cross, touch, repeat or have no area cover the cells they wind around", (): void => {
    const random: () => number = makeRng(0x9e6);
    const whole = (below: number): number => Math.floor(below * random());
    for (let round: number = 0; round < 300; ++round)
      assertInk(Array.from({ length: 1 + whole(5) }, (): IBox => {
        const x0: number = whole(10);
        const y0: number = whole(10);
        return { x0, y0, x1: x0 + whole(11 - x0), y1: y0 + whole(11 - y0), turn: random() < 0.5 ? 1 : -1 };
      }), 10);
  });

  test("boxes inside each other cover the cells they wind around, in any order", (): void => {
    // Every winding of five nested boxes, with the outermost first and last.
    for (let turns: number = 0; turns < 32; ++turns) {
      const boxes: IBox[] = Array.from({ length: 5 }, (_, at): IBox =>
        ({ x0: at, y0: at, x1: 11 - at, y1: 11 - at, turn: (turns >> at) & 1 ? 1 : -1 }));
      assertInk(boxes, 11);
      assertInk(boxes.reverse(), 11);
    }
  });

  test("a corner one spacing off a line keeps its ink, and one on it has none", (): void => {
    const near: AutoMovieVector2Tuple[] = [[0, 0], [1, 1], [2, 2 + 2 ** -51]];
    for (const corners of [near, [...near].reverse()]) {
      const regions: IAutoMoviePlanarRegion[] = regionsOf([contourOf(corners)]);
      assert.equal(regions.length, 1);
      assert.deepEqual(regions[0]!.outer.map(({ x, y }) => [x, y]), corners);
    }
    assert.deepEqual(regionsOf([contourOf([[0, 0], [1, 1], [2, 2]])]), []);
  });

  test("a contour too large for the tolerance leaves out the glyph and is told", (): void => {
    const good: IAutoMovieFontSegment[] = boxContour({ x0: 0, y0: 0, x1: 4, y1: 4, turn: 1 });
    const far: IAutoMovieFontSegment[] = boxContour({ x0: 0, y0: 0, x1: 1e18, y1: 4, turn: 1 });
    const result = regionsOfGlyph({ codePoint: 0x51, advance: 0, contours: [good, far, far] }, 0.5, 0.25);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]!.path, "$input.contours");
    assert.match(result.errors[0]!.reason, /U\+0051 .*consumes the chord tolerance/u);
  });
});
