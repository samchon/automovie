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
  return {
    reader: openTrueTypeBytes(bytes), glyf: { offset: 0, length: 49 }, loca: [0, 29, 49, 49], glyph: 0,
    bearing: (): number => 0, outlines: new Map(), cache: new Map(), findings: [],
  };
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
  return {
    reader: openTrueTypeBytes(bytes), glyf: { offset: 0, length: 119 }, loca: [0, 29, 85, 119], glyph: 0,
    bearing: (): number => 0, outlines: new Map(), cache: new Map(), findings: [],
  };
}

/** Start points of each contour of a glyph and the paths of what it tells. */
function starts(props: Props): { contours: number[][][]; paths: string[] } {
  const contours: number[][][] = readTrueTypeGlyphOutline(props).map(
    (contour: IAutoMovieFontSegment[]): number[][] => contour.map(({ start }: IAutoMovieFontSegment): number[] => start),
  );
  return { contours, paths: props.findings.map(({ path }): string => path) };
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

  test("counts component levels", (): void => {
    const props: Props = { ...outlines(), glyph: 2 };
    readTrueTypeGlyphOutline(props);
    assert.equal(props.outlines.get(2)!.depth, 1);
    assert.equal(props.outlines.get(0)!.depth, 0);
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

  test("puts the left edge of a glyph at its side bearing, and at that of the component whose metrics it uses", (): void => {
    // The box of glyph 0 starts at 1 and that of glyph 1 at 10, whatever their points say.
    const left = (glyph: number, flags: number, bearing: Props["bearing"]): number => {
      const props: Props = { ...font({ flags, component: 0 }), glyph, bearing };
      props.reader.bytes[3] = 1;
      props.reader.bytes[32] = 10;
      return readTrueTypeGlyphOutline(props)[0]![0]!.start[0];
    };
    const bearings: Props["bearing"] = (glyph: number): number => glyph === 0 ? 4 : 12;
    assert.equal(left(0, 0x000b, bearings), 3);
    // The component is placed at 10 without the shift of its own.
    assert.equal(left(1, 0x000b, bearings), 12);
    // USE_MY_METRICS.
    assert.equal(left(1, 0x020b, bearings), 13);
    // A glyph without a bearing stays where its points are.
    assert.equal(left(1, 0x000b, (): null => null), 10);
  });

  test("reads an empty loca span as no contours", (): void => {
    assert.deepEqual(readTrueTypeGlyphOutline({ ...font(), glyph: 2 }), []);
  });

  test("never reads past the glyph's loca span", (): void => {
    assert.deepEqual(starts({ ...font(), loca: [0, 28] }), { contours: [], paths: ["glyf[0]"] });
  });

  test("places a component without its joint where a joined point is absent", (): void => {
    assert.deepEqual(starts({ ...font({ flags: 0x0001, component: 0 }), glyph: 1 }), {
      contours: [[[0, 0], [4, 0], [0, 3]]],
      paths: ["glyf[1]"],
    });
  });

  test("leaves out a component that contains its composite and one that the font lacks", (): void => {
    assert.deepEqual(starts({ ...font({ flags: 0x000b, component: 1 }), glyph: 1 }), { contours: [], paths: ["glyf[1]"] });
    assert.deepEqual(starts({ ...font({ flags: 0x000b, component: 9 }), glyph: 1 }), { contours: [], paths: ["glyf[9]"] });
    // Glyphs 1 and 2 name each other, and 1 places the triangle as well.
    const looped: Props = composites([
      [
        { component: 0, flags: 0x0002, first: 1, second: 0 },
        { component: 2, flags: 0x0002, first: 0, second: 0 },
      ],
      [{ component: 1, flags: 0x0002, first: 0, second: 0 }],
    ]);
    assert.deepEqual(starts({ ...looped, glyph: 1 }), {
      contours: [[[1, 0], [5, 0], [1, 3]]],
      paths: ["glyf[2]"],
    });
  });

  test("joins a scaled accent to a point of its base exactly", (): void => {
    // Glyph 1 places the triangle, then half of it with point 0 on the base's point 2.
    const accented: Props = composites([[
      { component: 0, flags: 0x0002, first: 0, second: 0 },
      { component: 0, flags: 0x0008, first: 2, second: 0, scale: 0.5 },
    ]]);
    const [base, accent]: IAutoMovieFontSegment[][] = readTrueTypeGlyphOutline({ ...accented, glyph: 1 });
    assert.deepEqual(base![2]!.start, [0, 3]);
    assert.deepEqual(accent!.map(({ start }: IAutoMovieFontSegment): number[] => start), [[0, 3], [2, 3], [0, 4.5]]);
  });

  test("follows a chain of components to any depth", (): void => {
    const depth: number = 2000;
    const chain: Props = composites(Array.from({ length: depth }, (_: unknown, index: number): IPlacement[] => [
      { component: index, flags: 0x0002, first: 1, second: 0 },
    ]));
    const [contour]: IAutoMovieFontSegment[][] = readTrueTypeGlyphOutline({ ...chain, glyph: depth });
    assert.deepEqual(contour![0]!.start, [depth, 0]);
  });

  test("leaves out the components that multiply beyond the points a glyph can number", (): void => {
    const bomb: Props = composites(Array.from({ length: 16 }, (_: unknown, index: number): IPlacement[] =>
      Array.from({ length: 16 }, (): IPlacement => ({ component: index, flags: 0x0002, first: 0, second: 0 }))));
    // Glyph 3 has 3 * 16^3 points, of which 5 fit into 65536. No later glyph holds a second one.
    const contours: IAutoMovieFontSegment[][] = readTrueTypeGlyphOutline({ ...bomb, glyph: 16 });
    assert.equal(contours.length, 5 * 16 ** 3);
    assert.deepEqual(
      bomb.findings.map(({ path }): string => path),
      Array.from({ length: 13 }, (_: unknown, index: number): string => `glyf[${index + 4}]`),
    );
  });
});

interface IPlacement {
  component: number;
  flags: number;
  first: number;
  second: number;
  scale?: number;
}

/** The triangle of {@link font} as glyph 0, followed by composites with byte arguments. */
function composites(glyphs: readonly (readonly IPlacement[])[]): Props {
  const triangle: Props = font();
  const loca: number[] = [0, 29];
  const bytes: number[] = Array.from(triangle.reader.bytes.subarray(0, 29));
  const word = (value: number): void => { bytes.push((value >> 8) & 255, value & 255); };
  for (const placements of glyphs) {
    word(-1);
    for (let index: number = 0; index < 4; ++index) word(0);
    for (const [index, entry] of placements.entries()) {
      word(entry.flags | (index + 1 < placements.length ? 0x0020 : 0));
      word(entry.component);
      bytes.push(entry.first & 255, entry.second & 255);
      if (entry.scale !== undefined) word(entry.scale * 16384);
    }
    loca.push(bytes.length);
  }
  return {
    reader: openTrueTypeBytes(Uint8Array.from(bytes)), glyf: { offset: 0, length: bytes.length }, loca, glyph: 0,
    bearing: (): number => 0, outlines: new Map(), cache: new Map(), findings: [],
  };
}
