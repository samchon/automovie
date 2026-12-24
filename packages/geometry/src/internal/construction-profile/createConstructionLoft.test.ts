import type { IAutoMovieConstructionLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConstruction } from "../../geometry/construction/AutoMovieGeometryConstruction";
import { createConstructionLoft } from "./createConstructionLoft";

type Outline = IAutoMovieConstructionLoft.IKnot[];

/** Upright loft: `u` along X and `v` along Z advance along Y. */
function loft(
  sections: IAutoMovieConstructionLoft.ISection[],
  guides?: IAutoMovieConstructionLoft.IGuide[],
): IAutoMovieConstructionLoft {
  return {
    type: "loft",
    name: "part",
    axis: {
      type: "straight",
      origin: { x: 0, y: 0, z: 0 },
      u: { x: 1, y: 0, z: 0 },
      v: { x: 0, y: 0, z: 1 },
    },
    loops: [{ name: "skin", sections, guides }],
  };
}

/** `count` knots round the origin at the radius given for each. */
function round(count: number, radius: (i: number) => number, corner: boolean): Outline {
  return Array.from({ length: count }, (_, i) => {
    const angle: number = (2 * Math.PI * i) / count;
    return {
      point: [radius(i) * Math.cos(angle), radius(i) * Math.sin(angle)],
      ...(corner ? { corner } : {}),
    };
  });
}

/** Square of half width `half` with its corners marked. */
const square = (half: number): Outline =>
  ([[1, 1, "a"], [-1, 1, "b"], [-1, -1, "c"], [1, -1, "d"]] as const).map(([x, y, mark]) => ({
    point: [x * half, y * half],
    corner: true,
    mark,
  }));

/** Volume between a loft's level ends, and the count of edges without a mate. */
function measure(node: IAutoMovieConstructionLoft): { volume: number; open: number; positions: number[] } {
  const result = AutoMovieGeometryConstruction.realize({ name: "body", root: node }, { chord: 1e-4 });
  assert.deepEqual(result.diagnostics, []);
  const { positions, indices } = result.mesh;
  const at = (i: number): number[] => positions.slice(3 * i, 3 * i + 3);
  const cone = (a: number[], b: number[], c: number[]): number =>
    (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) + a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) / 6;
  const edges: Set<string> = new Set();
  let volume: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    volume += cone(at(a), at(b), at(c));
    for (const edge of [[a, b], [b, c], [c, a]]) edges.add(edge.join());
  }
  const rims: number[][] = [...edges].map((edge) => edge.split(",").map(Number)).filter(([a, b]) => !edges.has([b, a].join()));
  for (const [a, b] of rims) volume += cone(at(b!), at(a!), [0, at(a!)[1]!, 0]);
  return { volume, open: rims.length, positions };
}

describe("createConstructionLoft", () => {
  test("draws a beam of three flat sides and a star-shaped stem", () => {
    for (const [outline, area] of [
      [round(3, () => 0.1, true), (3 * Math.sqrt(3) * 0.1 ** 2) / 4],
      [round(10, (i) => (i % 2 === 0 ? 0.1 : 0.05), true), 5 * 0.1 * 0.05 * Math.sin(Math.PI / 5)],
    ] as const) {
      const { volume } = measure(loft([{ station: 0, outline }, { station: 2, outline }]));
      assert.ok(Math.abs(volume - 2 * area) <= 1e-12, `${volume} != ${2 * area}`);
    }
  });

  test("closes a five-lobed fruit in a point at both ends", () => {
    const outline: Outline = round(25, (i) => 0.05 * (1 + 0.15 * Math.cos((2 * Math.PI * i) / 5)), false);
    const tip: Outline = [{ point: [0, 0] }];
    const { volume, open } = measure(
      loft([
        { station: 0, outline: tip },
        { station: 0.03, outline },
        { station: 0.07, outline },
        { station: 0.1, outline: tip },
      ]),
    );
    assert.equal(open, 0);
    assert.ok(volume > 0);
  });

  test("turns outward whichever way the outline runs, and inward for a hole", () => {
    const sections = (outline: Outline) => [{ station: 0, outline }, { station: 1, outline }];
    const forward: Outline = round(5, () => 0.1, false);
    const { volume } = measure(loft(sections(forward)));
    assert.ok(volume > 0);
    assert.ok(Math.abs(measure(loft(sections([...forward].reverse()))).volume - volume) <= 1e-12);
    const hole: IAutoMovieConstructionLoft = loft(sections(forward));
    hole.loops[0]!.hole = true;
    assert.ok(Math.abs(measure(hole).volume + volume) <= 1e-12);
  });

  test("leads a marked corner through its guide and leaves the opposite one", () => {
    const { positions } = measure(
      loft([{ station: 0, outline: square(0.1) }, { station: 1, outline: square(0.1) }], [
        { mark: "a", points: [{ station: 0.5, point: [0.15, 0.2] }] },
      ]),
    );
    const nearest = (x: number, y: number, z: number): number => {
      let least: number = Infinity;
      for (let i: number = 0; i < positions.length; i += 3)
        least = Math.min(least, Math.hypot(positions[i]! - x, positions[i + 1]! - y, positions[i + 2]! - z));
      return least;
    };
    assert.ok(nearest(0.15, 0.5, 0.2) <= 1e-12);
    assert.ok(nearest(-0.1, 0.5, -0.1) <= 1e-12);
  });

  test("gives derivatives that match differences of its own points", () => {
    const source = createConstructionLoft(
      loft(
        [
          { station: 0, outline: square(0.1) },
          { station: 0.4, outline: square(0.08).flatMap((knot) => [{ point: knot.point, mark: knot.mark }]) },
          { station: 1, outline: square(0.12) },
        ],
        [{ mark: "a", points: [{ station: 0.7, point: [0.15, 0.15] }] }],
      ),
    );
    assert.ok(source.success);
    assert.equal(source.value.curves.size, 4);
    const [h, w]: [number, number] = [0.1, 1e-4];
    for (const curve of source.value.curves.values())
      for (const station of [130, 520, 777])
        for (const share of [0.2, 0.5, 0.83]) {
          const clock: number = curve.clock.start + share * (curve.clock.end - curve.clock.start);
          const jet = curve.jet(station, clock);
          assert.ok(jet.success);
          const at = (s: number, t: number, k: "u" | "v"): number => {
            const point = curve.point(station + s * h, clock + t * w);
            assert.ok(point.success);
            return point.value[k];
          };
          for (const k of ["u", "v"] as const) {
            const middle: number = at(0, 0, k);
            const near = (value: number, expected: number, by: number): void =>
              assert.ok(Math.abs(value - expected) <= by, `${value} != ${expected}`);
            near(jet.value.s[k], (at(1, 0, k) - at(-1, 0, k)) / (2 * h), 1e-4);
            near(jet.value.t[k], (at(0, 1, k) - at(0, -1, k)) / (2 * w), 1e-2);
            near(jet.value.ss[k], (at(1, 0, k) - 2 * middle + at(-1, 0, k)) / h ** 2, 1e-4);
            near(jet.value.tt[k], (at(0, 1, k) - 2 * middle + at(0, -1, k)) / w ** 2, 1);
            near(jet.value.st[k], (at(1, 1, k) - at(-1, 1, k) - at(1, -1, k) + at(-1, -1, k)) / (4 * h * w), 1e-3);
          }
        }
  });

  test("tells what a loft lacks", () => {
    const three: Outline = round(3, () => 1, true);
    for (const [sections, reason] of [
      [[three], /at least two sections/],
      [[three, three.slice(0, 2)], /at least three knots/],
      [[square(1), [...square(1)].reverse()], /the same way round/],
      [[square(1), three], /the same marks/],
      [[three, [three[0]!, three[0]!, three[1]!, three[2]!]], /neighbouring knots/],
    ] as const) {
      const refused = createConstructionLoft(loft(sections.map((outline, station) => ({ station, outline: [...outline] }))));
      assert.ok(!refused.success);
      assert.match(refused.errors[0]!.reason, reason);
    }
  });
});
