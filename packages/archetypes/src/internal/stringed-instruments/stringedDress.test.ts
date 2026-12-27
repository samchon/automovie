import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Options = Parameters<Parameters<typeof assertDetailNear>[0]>[0];

const extent = (points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z"): readonly [number, number] =>
  points.reduce<[number, number]>(([low, high], point) =>
    [Math.min(low, point[axis]), Math.max(high, point[axis])], [Infinity, -Infinity]);

const each = (count: number, ...names: string[]): string[] =>
  Array.from({ length: count }, (_, i) => names.map((name) => `string${i + 1}${name}`)).flat();

/** A frog cut out in front for the thumb: its outline seen from the side, in shares of its half sizes. */
const frogOf = (outline: readonly (readonly [number, number])[]) => (half: IAutoMovieVector3) =>
  [-half.z, half.z].flatMap((z) => outline.map(([x, y]) => [x * half.x, y * half.y, z] as const));

describe("stringed instruments in high detail", (): void => {
  const bowed = [
    "back", "belly", "neckHeel", "neck", "fingerboard", "nut", "pegbox", "scroll", "scrollEyes", "bridge", "tailpiece",
    ...each(4, "Peg", "PegHead"),
  ];

  test("cuts two feet and a waist into the bridge of a violin and bends its sound holes", (): void => {
    const { REFERENCE } = AutoMovieArchetypeViolin;
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeViolin.create({ ...REFERENCE, ...options }), bowed, 0.006,
      [{ string1Peg: [90] }],
    );
    const bridge = points("bridge");
    const [foot, top] = extent(bridge, "y");
    // No wood stands under the middle of the arch, and the crown is whole across it.
    const inner = (up: number): number => Math.min(
      ...bridge.filter(({ y }) => Math.abs(y - foot - up * (top - foot)) < 0.02 * (top - foot)).map(({ z }) => Math.abs(z)));
    assert.ok(inner(0) > 0.2 * extent(bridge, "z")[1]);
    assert.ok(inner(1) < 1e-9);
  });

  test("dresses a cello and its bow by the same forms", (): void => {
    const { REFERENCE } = AutoMovieArchetypeCello;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeCello.create({ kind: "cello", ...REFERENCE.cello, ...options }),
      bowed, 0.02,
    );
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeCello.create({ kind: "bow", ...REFERENCE.bow, ...options }),
      ["screw", "winding", "frog", "tipHead"], 0.003, [],
      { frog: frogOf([[-1, -1], [0.94, -1], [1, -0.94], [1, -0.2], [0.9, 0.14], [0.68, 0.36], [0.6, 0.62], [0.58, 1], [-0.94, 1], [-1, 0.94]]) },
    );
    // The throat opens at the front of the frog under the stick.
    const frog = points("frog");
    const [low, high] = extent(frog, "y");
    const front = (up: number): number => extent(frog.filter(({ y }) => y > low + up * (high - low)), "x")[1];
    assert.ok(front(0.95) < front(0));
  });

  test("ends the strings of a guitar in pins behind the saddle, at a narrow and a wide spacing", (): void => {
    const { REFERENCE } = AutoMovieArchetypeGuitar;
    for (const saddle of [0.052, 0.06]) {
      const points = assertDetailNear(
        (options: Options) => AutoMovieArchetypeGuitar.create({ ...REFERENCE, saddle, ...options }),
        [
          "back", "belly", "neckHeel", "neck", "nut", "bridge", "saddle", "tailButton", "heelButton",
          ...each(6, "Post", "Gear", "PegHead"),
        ],
        0.008, [{ string2Peg: [45] }],
      );
      const bridge = points("bridge");
      const top: number = extent(bridge, "y")[1];
      const pins = extent(bridge.filter(({ y }) => y > top - 1e-9), "z");
      assert.ok(Math.abs(pins[1] - pins[0] - saddle) <= 0.004);
    }
  });

  test("tapers the stick of a violin's bow and leaves one that bends as it is", (): void => {
    const { REFERENCE, create } = AutoMovieArchetypeViolinBow;
    const points = assertDetailNear(
      (options: Options) => create({ ...REFERENCE, ...options }), ["stick", "frog", "head"], 0.004, [],
      { frog: frogOf([
        [-1, -1], [0.94, -1], [1, -0.94], [1, -0.4], [0.86, -0.18], [0.62, -0.06], [0.44, 0.12], [0.36, 0.45], [0.3, 1],
        [-0.86, 1], [-1, 0.86],
      ]) },
    );
    const stick = points("stick");
    const thick = (from: number, to: number): number => {
      const [low, high] = extent(stick.filter(({ x }) => x > from && x < to), "z");
      return high - low;
    };
    assert.ok(thick(0.6, 0.73) < 0.7 * thick(0.1, 0.2));
    const bent = create({ ...REFERENCE, give: 0.01, detail: "high" });
    assert.deepEqual(bent.drawings!.map(({ part }) => part), ["frog", "head"]);
  });

  test("flutes the pillar of a harp between a base and a capital, short and tall", (): void => {
    const { BUILD, REFERENCE, create } = AutoMovieArchetypeHarp;
    for (const height of [0.9 * REFERENCE.height, REFERENCE.height]) {
      const points = assertDetailNear(
        (options: Options) => create({ ...REFERENCE, height, ...options }),
        ["foot", "pillar", "neck", "neckBlock", ...BUILD.pitches.map((pitch) => `string${pitch}Pin`)], 0.02, [],
        // The foot's moulding: how far each height of it stands in, in shares of the foot's height.
        { foot: ({ x, y, z }) => [
          [0, 0.02], [0.04, 0], [0.42, 0], [0.44, 0.08], [0.54, 0.09], [0.62, 0.14], [0.7, 0.24], [0.78, 0.26],
          [0.96, 0.3], [1, 0.34],
        ].flatMap(([at, inset]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([across, along]) => [
          across! * (x - 2 * inset! * y), (2 * at! - 1) * y, along! * (z - 2 * inset! * y),
        ] as const)) },
      );
      const pillar = points("pillar");
      const wide = (low: number, high: number): number => {
        const [left, right] = extent(pillar.filter(({ y }) => y > low && y < high), "x");
        return right - left;
      };
      const { footHeight, pillarDiameter } = REFERENCE;
      assert.ok(wide(footHeight - 1e-9, footHeight + 1e-3) > 1.2 * pillarDiameter);
      assert.ok(wide(0.4 * height, 0.6 * height) < pillarDiameter);
    }
  });

  test("thins a plectrum toward its edge and opens a strap's slide", (): void => {
    const { REFERENCE, create } = AutoMovieArchetypeInstrumentAccessory;
    const plate = assertDetailNear(
      (options: Options) => create({ kind: "plectrum", ...REFERENCE.plectrum, ...options }), ["plate"], 0.002,
    )("plate");
    const [low, high] = extent(plate, "y");
    const wide = (level: number): number => {
      const [left, right] = extent(plate.filter(({ y }) => Math.abs(y - level) < 1e-9), "x");
      return right - left;
    };
    assert.ok(wide(low) < wide((low + high) / 2 + 0.1 * (high - low)));
    const slide = assertDetailNear(
      (options: Options) => create({ kind: "saxophoneStrap", ...REFERENCE.saxophoneStrap, ...options }), ["adjuster"], 1e-6, [],
      // The edges of its bars, 0.18 of its width across, are cut back by 0.18 of that.
      { adjuster: ({ x, y, z }) => {
        const cut = 0.18 * 2 * Math.min(0.18 * x, y, z);
        return [-1, 1].flatMap((right) => [-1, 1].flatMap((up) => [-1, 1].flatMap((near) => [
          [right * x, up * (y - cut), near * (z - cut)],
          [right * (x - cut), up * y, near * (z - cut)],
          [right * (x - cut), up * (y - cut), near * z],
        ] as const)));
      } },
    )("adjuster");
    // Light falls through it on both sides of its middle bar.
    const [left, right] = extent(slide, "x");
    const [bottom, top] = extent(slide, "y");
    const open = slide.filter(({ x, y }) => {
      const across = Math.abs((2 * x - left - right) / (right - left));
      const up = Math.abs((2 * y - top - bottom) / (top - bottom));
      return across < 0.6 && up > 0.2 && up < 0.6;
    });
    assert.equal(open.length, 0);
  });
});
