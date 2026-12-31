import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieProceduralPattern,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { countMath } from "../internal/test/material/countMath";
import { proceduralOracle } from "../internal/test/material/proceduralOracle";
import { AutoMovieGeometryMaterial } from "./AutoMovieGeometryMaterial";
import { AutoMovieGeometryProceduralPattern } from "./AutoMovieGeometryProceduralPattern";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -5 },
  { x: 3, y: -4, z: 12 },
];

const SCALES: readonly number[] = [0.005, 0.1, 4];

const SAMPLE_POINTS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [0.13, -0.27, 0.41],
  [-1.7, 2.3, -0.9],
  [5.25, 0.75, 3.125],
];

const BASE_FRACTAL: IAutoMovieProceduralPattern.IFractal = {
  layer: 2,
  octaves: 3,
  lacunarity: 2,
  gain: 0.5,
};

function sampleAll(
  pattern: IAutoMovieProceduralPattern,
  scale: number,
  seed: number,
): number[] {
  return SAMPLE_POINTS.map((point: readonly [number, number, number]): number =>
    AutoMovieGeometryMaterial.proceduralPattern(
      { pattern, seed, scale },
      point,
    ),
  );
}

describe("AutoMovieGeometryProceduralPattern", (): void => {
  test("fractal produces bounded deterministic patterns across isotropic, stretched axes and scales", (): void => {
    const isotropic: IAutoMovieProceduralPattern =
      AutoMovieGeometryProceduralPattern.fractal(BASE_FRACTAL);
    for (const scale of SCALES) {
      const a: number[] = sampleAll(isotropic, scale, 7);
      const b: number[] = sampleAll(isotropic, scale, 7);
      assert.deepEqual(a, b);
      assert.ok(a.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1));
      assert.equal(
        AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: isotropic, seed: 7, scale },
          [0, 0, 0],
        ),
        0.5,
      );
    }

    // Stretching along X multiplies only the transverse frequencies.
    const sample = (ratio: number, y: number, z: number): number =>
      AutoMovieGeometryMaterial.proceduralPattern({
        pattern: AutoMovieGeometryProceduralPattern.fractal({
          ...BASE_FRACTAL, stretch: { axis: { x: 1, y: 0, z: 0 }, ratio },
        }),
        seed: 11, scale: 1,
      }, [0.2, y, z]);
    const value = sample(8, -0.03, 0.07);
    assert.equal(value, sample(1, -0.24, 0.56));
    assert.notEqual(value, sample(1, -0.03, 0.07));

    for (const axis of AXES) {
      for (const ratio of [1, 8, 50]) {
        const stretched: IAutoMovieProceduralPattern =
          AutoMovieGeometryProceduralPattern.fractal({
            ...BASE_FRACTAL,
            stretch: { axis, ratio },
          });
        const values: number[] = sampleAll(stretched, 0.25, 11);
        assert.ok(
          values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
        );
      }
    }
  });

  test("joints mixes cell differences and fractal noise across shares and scales", (): void => {
    for (const share of [0, 0.25, 0.5, 1]) {
      const pattern: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.joints({
          ...BASE_FRACTAL,
          layer: 12,
          share,
        });
      for (const scale of SCALES) {
        const values: number[] = sampleAll(pattern, scale, 19);
        assert.ok(
          values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
        );
      }
    }
    const pureNoise: IAutoMovieProceduralPattern =
      AutoMovieGeometryProceduralPattern.joints({
        ...BASE_FRACTAL,
        layer: 12,
        share: 1,
      });
    const matchedFractal: IAutoMovieProceduralPattern =
      AutoMovieGeometryProceduralPattern.fractal({
        ...BASE_FRACTAL,
        layer: 13,
      });
    for (const point of SAMPLE_POINTS) {
      const j: number = AutoMovieGeometryMaterial.proceduralPattern(
        { pattern: pureNoise, seed: 5, scale: 0.2 },
        point,
      );
      const f: number = AutoMovieGeometryMaterial.proceduralPattern(
        { pattern: matchedFractal, seed: 5, scale: 0.2 },
        point,
      );
      assert.ok(Math.abs(j - f) <= 1e-12);
    }
  });

  test("rings builds coaxial periodic rings along any nonzero axis and scale", (): void => {
    for (const axis of AXES) {
      const unperturbed: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.rings({
          ...BASE_FRACTAL,
          axis,
          amplitude: 0,
          wander: 4,
        });
      const frame: AutoMovieGeometryMaterial.IProceduralFrame =
        AutoMovieGeometryMaterial.proceduralFrame(axis);
      for (const scale of SCALES) {
        const onAxis: number = AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: unperturbed, seed: 3, scale },
          [
            frame.along[0] * 1.7 * scale,
            frame.along[1] * 1.7 * scale,
            frame.along[2] * 1.7 * scale,
          ],
        );
        const halfRing: number = AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: unperturbed, seed: 3, scale },
          [
            frame.across[0] * 0.5 * scale,
            frame.across[1] * 0.5 * scale,
            frame.across[2] * 0.5 * scale,
          ],
        );
        const fullRing: number = AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: unperturbed, seed: 3, scale },
          [
            frame.normal[0] * scale,
            frame.normal[1] * scale,
            frame.normal[2] * scale,
          ],
        );
        assert.ok(Math.abs(onAxis) <= 1e-12);
        assert.ok(Math.abs(halfRing - 1) <= 1e-12);
        assert.ok(Math.abs(fullRing) <= 1e-12);
      }

      const perturbed: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.rings({
          ...BASE_FRACTAL,
          axis,
          amplitude: 0.35,
          wander: 3,
        });
      const values: number[] = sampleAll(perturbed, 0.1, 29);
      assert.ok(
        values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
      );
    }
  });

  test("weave alternates warp and weft threads across arbitrary axes, jitter and scales", (): void => {
    for (const axis of AXES) {
      const clean: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.weave({
          axis,
          jitter: 0,
          layer: 20,
        });
      const frame: AutoMovieGeometryMaterial.IProceduralFrame =
        AutoMovieGeometryMaterial.proceduralFrame(axis);
      for (const scale of SCALES) {
        const corner: [number, number, number] = [
          (2 * frame.along[0] + 3 * frame.across[0]) * scale,
          (2 * frame.along[1] + 3 * frame.across[1]) * scale,
          (2 * frame.along[2] + 3 * frame.across[2]) * scale,
        ];
        const center: [number, number, number] = [
          (2.5 * frame.along[0] + 3.5 * frame.across[0]) * scale,
          (2.5 * frame.along[1] + 3.5 * frame.across[1]) * scale,
          (2.5 * frame.along[2] + 3.5 * frame.across[2]) * scale,
        ];
        assert.ok(
          Math.abs(
            AutoMovieGeometryMaterial.proceduralPattern(
              { pattern: clean, seed: 4, scale },
              corner,
            ),
          ) <= 1e-12,
        );
        assert.ok(
          Math.abs(
            AutoMovieGeometryMaterial.proceduralPattern(
              { pattern: clean, seed: 4, scale },
              center,
            ) - 1,
          ) <= 1e-12,
        );
      }

      const jittered: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.weave({
          axis,
          jitter: 0.25,
          layer: 20,
        });
      const values: number[] = sampleAll(jittered, 0.05, 41);
      assert.ok(
        values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
      );
    }
  });

  test("omits zero-weight noise, cell, and random branches from generated pattern trees", (): void => {
    const countType = (node: IAutoMovieProceduralPattern, kind: IAutoMovieProceduralPattern["type"]): number => {
      let total: number = node.type === kind ? 1 : 0;
      if ("of" in node) {
        const children = Array.isArray(node.of) ? node.of : [node.of];
        for (const child of children) total += countType(child, kind);
      }
      if ("at" in node && node.at) {
        total += countType(node.at.x, kind) + countType(node.at.y, kind) + countType(node.at.z, kind);
      }
      return total;
    };

    const pureCells = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer: 12, share: 0 });
    assert.equal(countType(pureCells, "noise"), 0);
    assert.equal(countType(pureCells, "cells"), 2);

    const pureNoise = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer: 12, share: 1 });
    assert.equal(countType(pureNoise, "cells"), 0);
    assert.equal(countType(pureNoise, "noise"), 1);

    const unperturbedRings = AutoMovieGeometryProceduralPattern.rings({
      ...BASE_FRACTAL, axis: { x: 0, y: 1, z: 0 }, amplitude: 0, wander: 4,
    });
    assert.equal(countType(unperturbedRings, "noise"), 0);

    const cleanWeave = AutoMovieGeometryProceduralPattern.weave({
      axis: { x: 1, y: 0, z: 0 }, jitter: 0, layer: 20,
    });
    assert.equal(countType(cleanWeave, "random"), 0);
  });
});

/** Bases by hand: across is along x Z over its length, or along x X near Z, and normal is along x across. */
const BASES: readonly {
  readonly axis: IAutoMovieVector3;
  readonly along: proceduralOracle.ITriple;
  readonly across: proceduralOracle.ITriple;
  readonly normal: proceduralOracle.ITriple;
}[] = [
  {
    axis: { x: 3, y: -4, z: 12 },
    along: [3 / 13, -4 / 13, 12 / 13],
    across: [-4 / 5, -3 / 5, 0],
    normal: [36 / 65, -48 / 65, -25 / 65],
  },
  // The square of this sine to Z is lost beside one, so the length is one.
  { axis: { x: 1e-9, y: 0, z: 1 }, along: [1e-9, 0, 1], across: [0, 1, 0], normal: [-1, 0, 1e-9] },
];

const FEATURES: readonly proceduralOracle.ITriple[] = [
  [0.13, -0.27, 0.41],
  [-1.7, 2.3, -0.9],
  [5.25, -3.75, 3.125],
  [-6.4, -0.35, 2.2],
];

function dot(a: proceduralOracle.ITriple, b: proceduralOracle.ITriple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Read a declaration at a place in features, once as built and once after serialization. */
function readTwice(pattern: IAutoMovieProceduralPattern, seed: number, at: proceduralOracle.ITriple): number {
  const read = (own: IAutoMovieProceduralPattern): number =>
    AutoMovieGeometryMaterial.proceduralPattern({ pattern: own, seed, scale: 1 }, at);
  const value: number = read(pattern);
  assert.ok(Object.is(read(JSON.parse(JSON.stringify(pattern)) as IAutoMovieProceduralPattern), value));
  return value;
}

/** Count the projections and sines that `act` evaluates in a pattern, by one read of each in the evaluator. */
function countNodes(pattern: IAutoMovieProceduralPattern, act: () => void): { projections: number; sines: number } {
  const counts = { projections: 0, sines: 0 };
  const seen: Set<IAutoMovieProceduralPattern> = new Set();
  function watch(node: IAutoMovieProceduralPattern): void {
    if (seen.has(node)) return;
    seen.add(node);
    if (node.type === "coordinate") {
      const { x }: IAutoMovieVector3 = node.direction;
      Object.defineProperty(node.direction, "x", {
        get: (): number => {
          ++counts.projections;
          return x;
        },
      });
    }
    if ("at" in node) for (const axis of ["x", "y", "z"] as const) watch(node.at[axis]);
    if ("of" in node) {
      const operand: IAutoMovieProceduralPattern | IAutoMovieProceduralPattern[] = node.of;
      for (const child of Array.isArray(operand) ? operand : [operand]) watch(child);
      if (node.type === "sine")
        Object.defineProperty(node, "of", {
          get: (): typeof operand => {
            ++counts.sines;
            return operand;
          },
        });
    }
  }
  watch(pattern);
  act();
  return counts;
}

describe("AutoMovieGeometryProceduralPattern against independent fields", (): void => {
  test("a stretched fractal is centred noise in its own basis, formed once for all probes", (): void => {
    for (const { axis, along, across, normal } of BASES) {
      const props = { ...BASE_FRACTAL, stretch: { axis, ratio: 8 } };
      const pattern = AutoMovieGeometryProceduralPattern.fractal(props);
      for (const at of FEATURES) {
        const noise: number = proceduralOracle.fractal(11, BASE_FRACTAL, [
          dot(at, along), 8 * dot(at, across), 8 * dot(at, normal),
        ]);
        assert.ok(nclose(readTwice(pattern, 11, at), 0.5 + 0.5 * noise, 1e-12));
      }
      for (const count of [4, 8]) {
        const probe = (own: IAutoMovieProceduralPattern, i: number): number =>
          AutoMovieGeometryMaterial.proceduralPattern({ pattern: own, seed: 11, scale: 1 }, FEATURES[i % 4]!);
        const once = countMath("sqrt", (): void => {
          const own = AutoMovieGeometryProceduralPattern.fractal(props);
          for (let i: number = 0; i < count; ++i) probe(own, i);
        });
        // One root each for the axis, its sine to Z and a cross with X.
        assert.ok(once.calls <= 3, `${once.calls} roots for ${count} probes`);
        const each = countMath("sqrt", (): void => {
          for (let i: number = 0; i < count; ++i) probe(AutoMovieGeometryProceduralPattern.fractal(props), i);
        });
        assert.ok(each.calls > 3);
      }
    }
  });

  test("joints mix the held gap of two sorted distances with noise of the next stream, wrapped to a word", (): void => {
    for (const layer of [12, 0xffffffff])
      for (const share of [0, 0.25, 1]) {
        const pattern = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer, share });
        for (const at of FEATURES) {
          const [f1, f2]: readonly number[] = proceduralOracle.distances(19, layer, at);
          const noise: number = proceduralOracle.fractal(19, { ...BASE_FRACTAL, layer: layer === 12 ? 13 : 0 }, at);
          const expected: number = (1 - share) * Math.min(1, f2! - f1!) + share * (0.5 + 0.5 * noise);
          assert.ok(nclose(readTwice(pattern, 19, at), expected, 1e-12));
        }
      }
    const wrapped = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer: 0xffffffff, share: 0.25 });
    assert.ok(!JSON.stringify(wrapped).includes("4294967296"));
  });

  test("a mixed joint projects its place once for both ranks and the noise", (): void => {
    for (const count of [2, 4]) {
      const run = (own: IAutoMovieProceduralPattern): number =>
        countNodes(own, (): void => {
          for (const at of FEATURES.slice(0, count))
            AutoMovieGeometryMaterial.proceduralPattern({ pattern: own, seed: 19, scale: 1 }, at);
        }).projections;
      const pattern = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer: 12, share: 0.25 });
      // The copy holds a place for each of its three readers.
      const copy = JSON.parse(JSON.stringify(pattern)) as IAutoMovieProceduralPattern;
      assert.ok(run(pattern) <= 3 * count);
      assert.ok(run(copy) > 3 * count);
    }
  });

  test("rings are the raised cosine of radius and wander", (): void => {
    for (const { axis, across, normal } of BASES)
      for (const amplitude of [0, 0.35, 2.5]) {
        const pattern = AutoMovieGeometryProceduralPattern.rings({ ...BASE_FRACTAL, axis, amplitude, wander: 3 });
        for (const at of FEATURES) {
          const radius: number = Math.hypot(dot(at, across), dot(at, normal));
          const noise: number = proceduralOracle.fractal(29, BASE_FRACTAL, [at[0] / 3, at[1] / 3, at[2] / 3]);
          const expected: number = (1 - Math.cos(2 * Math.PI * (radius + amplitude * noise))) / 2;
          assert.ok(nclose(readTwice(pattern, 29, at), expected, 1e-12));
        }
      }
    // Whole radii are valleys and half ones crests, up to the last radius with a half.
    const plain = AutoMovieGeometryProceduralPattern.rings({
      ...BASE_FRACTAL, axis: { x: 0, y: 1, z: 0 }, amplitude: 0, wander: 3,
    });
    for (const radius of [2 ** 40, 2 ** 52 - 1, 2 ** 53, 2 ** 80]) assert.equal(readTwice(plain, 1, [radius, 7, 0]), 0);
    assert.equal(readTwice(plain, 1, [2 ** 52 - 0.5, 7, 0]), 1);
    // The reciprocal of this wavelength is past the range. The place is 1.5, 2.5 and 3.5 of it.
    const wander: number = 2 ** -1073;
    const single: IAutoMovieProceduralPattern.IFractal = { ...BASE_FRACTAL, octaves: 1 };
    const fine = AutoMovieGeometryProceduralPattern.rings({
      ...single, axis: { x: 0, y: 1, z: 0 }, amplitude: 0.35, wander,
    });
    const shift: number = 0.35 * proceduralOracle.fractal(29, single, [1.5, 2.5, 3.5]);
    assert.ok(
      nclose(readTwice(fine, 29, [1.5 * wander, 2.5 * wander, 3.5 * wander]), (1 - Math.cos(2 * Math.PI * shift)) / 2, 1e-12),
    );
  });

  test("rings take one length and one sine a probe, and no noise without amplitude", (): void => {
    for (const count of [2, 4]) {
      const props = { ...BASE_FRACTAL, axis: { x: 3, y: -4, z: 12 }, amplitude: 0, wander: 3 };
      const probe = (own: IAutoMovieProceduralPattern): void => {
        for (const at of FEATURES.slice(0, count))
          AutoMovieGeometryMaterial.proceduralPattern({ pattern: own, seed: 29, scale: 1 }, at);
      };
      const still = AutoMovieGeometryProceduralPattern.rings(props);
      const moved = AutoMovieGeometryProceduralPattern.rings({ ...props, amplitude: 0.35 });
      assert.ok(countMath("sqrt", (): void => probe(still)).calls <= count);
      assert.equal(countMath("imul", (): void => probe(still)).calls, 0);
      assert.ok(countMath("imul", (): void => probe(moved)).calls > 0);
      const each = countMath("sqrt", (): void => {
        for (let i: number = 0; i < count; ++i) AutoMovieGeometryProceduralPattern.rings(props);
        probe(still);
      });
      assert.ok(each.calls > count);
      // The copy holds a wave for each factor of the square.
      const copy = JSON.parse(JSON.stringify(still)) as IAutoMovieProceduralPattern;
      assert.ok(countNodes(copy, (): void => probe(copy)).sines > count);
      assert.ok(countNodes(still, (): void => probe(still)).sines <= count);
    }
  });

  test("weave is two trains of squared sines, raised by turns at either sign of a thread", (): void => {
    for (const { axis, along, across } of BASES)
      for (const [layer, jitter] of [[20, 0], [20, 0.25], [0xffffffff, 0.25]] as const) {
        const pattern = AutoMovieGeometryProceduralPattern.weave({ axis, jitter, layer });
        for (const at of FEATURES) {
          const a: number = dot(at, along);
          const b: number = dot(at, across);
          const [warp, weft]: number[] = [Math.floor(b), Math.floor(a)];
          // A thread rides over the others where the sine along its run, shifted by its index, is positive.
          const height = (own: number, run: number, side: number, index: number, stream: number): number =>
            Math.sin(Math.PI * own) ** 2 *
            (0.5 + 0.5 * side * Math.sin(Math.PI * (run + index))) *
            (1 - jitter + jitter * proceduralOracle.random(41, stream, [index, 0, 0]));
          const expected: number = Math.max(
            height(b, a, 1, warp!, layer),
            height(a, b, -1, weft!, layer === 20 ? 21 : 0),
          );
          assert.ok(nclose(readTwice(pattern, 41, at), expected, 1e-12));
        }
      }
  });

  test("weave keeps its profiles, its parity and its streams at thread numbers without a spare bit", (): void => {
    const cloth = (jitter: number): IAutoMovieProceduralPattern =>
      AutoMovieGeometryProceduralPattern.weave({ axis: { x: 0, y: 1, z: 0 }, jitter, layer: 20 });
    // Along is Y and across is X. On the seam of an even thread the other stands half raised.
    assert.equal(readTwice(cloth(0), 4, [2 ** 53, 0.5, 0]), 0.5);
    assert.equal(readTwice(cloth(0), 4, [-(2 ** 53), 2 ** 53, 0]), 0);
    // At a crossing's centre with full jitter, the value is the draw of the thread on top.
    for (const [warp, weft] of [
      [2 ** 51, 2 ** 51 - 2],
      [2 ** 51, 2 ** 51 - 1],
      [-(2 ** 51) + 1, 2 ** 51 - 2],
      [-(2 ** 51) + 1, -3],
    ] as const) {
      const even: boolean = (BigInt(warp) + BigInt(weft)) % 2n === 0n;
      const expected: number = even
        ? proceduralOracle.random(4, 20, [warp, 0, 0])
        : proceduralOracle.random(4, 21, [weft, 0, 0]);
      assert.ok(nclose(readTwice(cloth(1), 4, [warp + 0.5, weft + 0.5, 0]), expected, 1e-15));
    }
  });

  test("weave takes two sines a probe", (): void => {
    for (const count of [2, 4]) {
      const run = (own: IAutoMovieProceduralPattern): number =>
        countNodes(own, (): void => {
          for (const at of FEATURES.slice(0, count))
            AutoMovieGeometryMaterial.proceduralPattern({ pattern: own, seed: 41, scale: 1 }, at);
        }).sines;
      const pattern = AutoMovieGeometryProceduralPattern.weave({ axis: { x: 3, y: -4, z: 12 }, jitter: 0.25, layer: 20 });
      // The copy holds a profile for each height and each run.
      const copy = JSON.parse(JSON.stringify(pattern)) as IAutoMovieProceduralPattern;
      assert.ok(run(pattern) <= 2 * count);
      assert.ok(run(copy) > 2 * count);
    }
  });
});
