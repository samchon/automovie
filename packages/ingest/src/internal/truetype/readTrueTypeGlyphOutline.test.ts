import type { IAutoMovieFontSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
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

describe("readTrueTypeGlyphOutline", (): void => {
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
    assert.throws(() => readTrueTypeGlyphOutline({ ...font(), loca: [0, 28] }), {
      message: "TrueType glyph 0 reads byte 28, past its loca span ending at byte 28",
    });
  });

  test("refuses point matching, a composite that contains itself and a glyph past the font", (): void => {
    assert.throws(() => readTrueTypeGlyphOutline({ ...font({ flags: 0x0001, component: 0 }), glyph: 1 }), {
      message:
        "TrueType composite glyph 1 places component 0 by matching point numbers, which is not supported; use x/y offsets",
    });
    assert.throws(() => readTrueTypeGlyphOutline({ ...font({ flags: 0x000b, component: 1 }), glyph: 1 }), {
      message: "TrueType composite glyph 1 contains itself through glyph 1",
    });
    assert.throws(() => readTrueTypeGlyphOutline({ ...font(), glyph: 3 }), {
      message: "TrueType glyph 3 is past the font's 3 glyphs",
    });
  });
});
