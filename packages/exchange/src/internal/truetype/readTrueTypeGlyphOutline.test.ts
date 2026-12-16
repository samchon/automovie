import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFontSegment } from "@automovie/interface";

import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeGlyphOutline } from "./readTrueTypeGlyphOutline";

type Props = Parameters<typeof readTrueTypeGlyphOutline>[0];

/**
 * Glyph 0 (bytes 0..29) is the on-curve triangle (0, 0), (4, 0), (0, 3) as
 * signed word deltas. Glyph 1 (bytes 29..49) is glyph 0 scaled by 0.5 and
 * moved by (10, 20). Glyph 2 is empty.
 */
function font(composite: { flags: number; component: number } = { flags: 0x000b, component: 0 }): Props {
  const bytes: Uint8Array = new Uint8Array(49);
  const view: DataView = new DataView(bytes.buffer);
  view.setInt16(0, 1);
  view.setUint16(10, 2);
  bytes.set([1, 1, 1], 14);
  view.setInt16(19, 4);
  view.setInt16(21, -4);
  view.setInt16(27, 3);
  // Flags: ARG_1_AND_2_ARE_WORDS, ARGS_ARE_XY_VALUES and WE_HAVE_A_SCALE.
  view.setInt16(29, -1);
  view.setUint16(39, composite.flags);
  view.setUint16(41, composite.component);
  view.setInt16(43, 10);
  view.setInt16(45, 20);
  view.setInt16(47, 0.5 * 16384);
  return { reader: openTrueTypeBytes(bytes), glyf: 0, loca: [0, 29, 49, 49], glyph: 0, cache: new Map() };
}

/**
 * Glyph 0 is the triangle of {@link font}. Glyph 1 holds two contours with
 * long deltas: the off-curve square corners (0, 0), (0, 100), (100, 100),
 * (100, 0), then off-curve (10, 0) followed by on-curve (20, 10), (0, 10) and a
 * repeated (0, 10). Glyph 2 places glyph 0 twice: with byte offsets (10, -20)
 * and x/y scales 0.5 and 1.5, then by the matrix [1 0.25; 0 1] with the offset
 * (4, 8) scaled by it.
 */
function outlines(): Props {
  const triangle: Props = font();
  const bytes: Uint8Array = new Uint8Array(119);
  bytes.set(triangle.reader.bytes.subarray(0, 29));
  const view: DataView = new DataView(bytes.buffer);
  view.setInt16(29, 2);
  view.setUint16(39, 3);
  view.setUint16(41, 7);
  bytes.set([0, 0, 0, 0, 0, 1, 1, 1], 45);
  [0, 0, 100, 0, -90, 10, -20, 0].forEach((delta: number, index: number): void => view.setInt16(53 + index * 2, delta));
  [0, 100, 0, -100, 0, 10, 0, 0].forEach((delta: number, index: number): void => view.setInt16(69 + index * 2, delta));
  // ARGS_ARE_XY_VALUES with WE_HAVE_AN_X_AND_Y_SCALE and MORE_COMPONENTS.
  view.setInt16(85, -1);
  view.setUint16(95, 0x0062);
  view.setInt8(99, 10);
  view.setInt8(100, -20);
  view.setInt16(101, 0.5 * 16384);
  view.setInt16(103, 1.5 * 16384);
  // ARGS_ARE_XY_VALUES with WE_HAVE_A_TWO_BY_TWO and SCALED_COMPONENT_OFFSET.
  view.setUint16(105, 0x0882);
  view.setInt8(109, 4);
  view.setInt8(110, 8);
  view.setInt16(111, 16384);
  view.setInt16(113, 0);
  view.setInt16(115, 0.25 * 16384);
  view.setInt16(117, 16384);
  return { reader: openTrueTypeBytes(bytes), glyf: 0, loca: [0, 29, 85, 119], glyph: 0, cache: new Map() };
}

describe("readTrueTypeGlyphOutline", (): void => {
  test("starts an all-off-curve contour at an implied midpoint and drops a degenerate closing piece", (): void => {
    assert.deepEqual(readTrueTypeGlyphOutline({ ...outlines(), glyph: 1 }), [
      [
        { start: [50, 0], control: [0, 0], end: [0, 50] },
        { start: [0, 50], control: [0, 100], end: [50, 100] },
        { start: [50, 100], control: [100, 100], end: [100, 50] },
        { start: [100, 50], control: [100, 0], end: [50, 0] },
      ],
      // Starts at the last on-curve point; the repeated point closes onto itself.
      [
        { start: [0, 10], control: [10, 0], end: [20, 10] },
        { start: [20, 10], control: [10, 10], end: [0, 10] },
      ],
    ]);
  });

  test("transforms components by separate x and y scales and by a two-by-two matrix with a scaled offset", (): void => {
    assert.deepEqual(readTrueTypeGlyphOutline({ ...outlines(), glyph: 2 }), [
      [
        { start: [10, -20], control: [11, -20], end: [12, -20] },
        { start: [12, -20], control: [11, -17.75], end: [10, -15.5] },
        { start: [10, -15.5], control: [10, -17.75], end: [10, -20] },
      ],
      [
        { start: [6, 8], control: [8, 8], end: [10, 8] },
        { start: [10, 8], control: [8.375, 9.5], end: [6.75, 11] },
        { start: [6.75, 11], control: [6.375, 9.5], end: [6, 8] },
      ],
    ]);
  });

  test("reads signed word deltas as one closed contour and caches it", (): void => {
    const props: Props = font();
    const segments: IAutoMovieFontSegment[][] = readTrueTypeGlyphOutline(props);
    assert.deepEqual(segments, [
      [
        { start: [0, 0], control: [2, 0], end: [4, 0] },
        { start: [4, 0], control: [2, 1.5], end: [0, 3] },
        { start: [0, 3], control: [0, 1.5], end: [0, 0] },
      ],
    ]);
    assert.equal(readTrueTypeGlyphOutline(props), segments);
  });

  test("scales and moves a composite's component", (): void => {
    assert.deepEqual(readTrueTypeGlyphOutline({ ...font(), glyph: 1 }), [
      [
        { start: [10, 20], control: [11, 20], end: [12, 20] },
        { start: [12, 20], control: [11, 20.75], end: [10, 21.5] },
        { start: [10, 21.5], control: [10, 20.75], end: [10, 20] },
      ],
    ]);
  });

  test("reads an empty loca span as no contours", (): void => {
    assert.deepEqual(readTrueTypeGlyphOutline({ ...font(), glyph: 2 }), []);
  });

  test("never reads past the glyph's loca span", (): void => {
    assert.throws((): ReturnType<typeof readTrueTypeGlyphOutline> => readTrueTypeGlyphOutline({ ...font(), loca: [0, 28] }), {
      message: "TrueType glyph 0 reads byte 28, past its loca span ending at byte 28",
    });
  });

  test("refuses point matching, a composite that contains itself and a glyph past the font", (): void => {
    assert.throws((): ReturnType<typeof readTrueTypeGlyphOutline> => readTrueTypeGlyphOutline({ ...font({ flags: 0x0001, component: 0 }), glyph: 1 }), {
      message:
        "TrueType composite glyph 1 places component 0 by matching point numbers, which is not supported; use x/y offsets",
    });
    assert.throws((): ReturnType<typeof readTrueTypeGlyphOutline> => readTrueTypeGlyphOutline({ ...font({ flags: 0x000b, component: 1 }), glyph: 1 }), {
      message: "TrueType composite glyph 1 contains itself through glyph 1",
    });
    assert.throws((): ReturnType<typeof readTrueTypeGlyphOutline> => readTrueTypeGlyphOutline({ ...font(), glyph: 3 }), {
      message: "TrueType glyph 3 is past the font's 3 glyphs",
    });
  });
});
